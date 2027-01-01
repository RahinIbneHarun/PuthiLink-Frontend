"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, PenTool, X } from "lucide-react";
import { CreatorAvatar } from "@/components/feed/CreatorAvatar";
import { FollowButton } from "@/components/feed/FollowButton";
import { CreatePostDialog } from "@/components/feed/CreatePostDialog";
import { PostCard } from "@/components/feed/PostCard";
import { RequestPostDialog } from "@/components/feed/RequestPostDialog";
import { useGetFeedQuery } from "@/features/feed/feedApi";
import { useAppSelector } from "@/hooks/redux";
import type { FeedFilters } from "@/interfaces/feed.interface";
import { feedItemToFeedPost } from "@/lib/feed/adapters";
import { filtersFromParams, filtersToQuery, matchesFilters, rankPosts } from "@/lib/feed/utils";
import { useCreatorMap } from "@/lib/feed/use-creators";

/** The newsfeed list: URL filters, hidden/affinity preferences, cursor pagination. */
export function Newsfeed() {
  const params = useSearchParams();
  const filters = useMemo(() => filtersFromParams(params), [params]);
  const hidden = useAppSelector((s) => s.feedUi.hidden);
  const topicAffinity = useAppSelector((s) => s.feedUi.topicAffinity);
  const creatorAffinity = useAppSelector((s) => s.feedUi.creatorAffinity);
  const creatorById = useCreatorMap();

  // Page number for backend pagination (starts at 1).
  const [pageNum, setPageNum] = useState(1);
  const { data: page, isFetching, isError, refetch } = useGetFeedQuery({
    page: pageNum,
    filters: {
      ...(filters.topic ? { topic: filters.topic } : {}),
      ...(filters.q ? { search: filters.q } : {}),
    },
  });

  const posts = useMemo(() => {
    // Server filters are sent as query params; this client pass keeps the
    // UI correct even if the backend ignores one (and powers the version
    // filter, which has no backend column).
    const adapted = (page?.items ?? []).map(feedItemToFeedPost);
    const visible = adapted.filter(
      (p) =>
        !hidden.includes(p.id) &&
        matchesFilters(p, filters, creatorById.get(p.creatorId)?.name),
    );
    return rankPosts(visible, topicAffinity, creatorAffinity);
  }, [page, filters, hidden, topicAffinity, creatorAffinity, creatorById]);

  // Infinite scroll: ask for the next page when the sentinel appears.
  const sentinel = useRef<HTMLDivElement>(null);
  const nextPage = page?.nextPage ?? null;
  const loadingMore = isFetching && pageNum > 1;

  // Restart from page one whenever the filters change (adjust-during-render).
  const filterKey = params.toString();
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  if (filterKey !== prevFilterKey) {
    setPrevFilterKey(filterKey);
    setPageNum(1);
  }

  useEffect(() => {
    const el = sentinel.current;
    if (!el || !nextPage || loadingMore) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && nextPage) setPageNum(nextPage);
      },
      { rootMargin: "600px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [nextPage, loadingMore]);

  const creator = filters.creator ? creatorById.get(filters.creator) : undefined;

  if (isError && !page) {
    return (
      <div className="w-full rounded-2xl border border-dashed border-border p-12 text-center">
        <h3 className="font-semibold">Couldn&apos;t load the feed</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Check your connection and the API, then try again.
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="mt-4 inline-flex h-9 items-center rounded-full border border-border px-4 text-sm font-medium hover:bg-muted"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!page) {
    return <FeedSkeleton />;
  }

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-serif text-2xl font-normal tracking-tight sm:text-3xl">Newsfeed</h1>
        <div className="flex items-center gap-2">
          <CreatePostDialog />
          <Link
            href="/feed/create"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
          >
            <PenTool className="size-3.5 text-primary" />
            Draw &amp; Edit
          </Link>
          <RequestPostDialog />
        </div>
      </div>

      {creator && (
        <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4">
          <CreatorAvatar creator={creator} size={48} />
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">Recent uploads from</p>
            <Link href={`/feed/creator/${creator.id}`} className="font-semibold hover:underline">
              {creator.name}
            </Link>
          </div>
          <FollowButton creatorId={creator.id} />
        </div>
      )}

      <ActiveFilters filters={filters} />

      {posts.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}

      {posts.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border p-12 text-center">
          <h3 className="font-semibold">Nothing matches these filters</h3>
          <p className="mt-1 text-sm text-muted-foreground">Try a broader search or clear some filters.</p>
          <Link href="/feed" className="mt-4 inline-flex h-9 items-center rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground">
            Clear all
          </Link>
        </div>
      )}

      <div ref={sentinel} className="flex justify-center py-6">
        {isError ? (
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span>Couldn&apos;t load more posts.</span>
            <button
              type="button"
              onClick={() => refetch()}
              className="rounded-full border border-border px-3 py-1 font-medium text-foreground hover:bg-muted"
            >
              Retry
            </button>
          </div>
        ) : nextPage ? (
          <Loader2 className="size-5 animate-spin text-muted-foreground" aria-label="Loading more" />
        ) : (
          posts.length > 0 && <p className="text-xs text-muted-foreground">You&apos;re all caught up ✨</p>
        )}
      </div>
    </div>
  );
}

const FILTER_LABELS: Partial<Record<keyof FeedFilters, string>> = {
  q: "Search",
  category: "Category",
  subject: "Subject",
  chapter: "Chapter",
  topic: "Topic",
  version: "Version",
  from: "From",
  to: "To",
};

function ActiveFilters({ filters }: { filters: FeedFilters }) {
  const router = useRouter();
  const entries = (Object.keys(FILTER_LABELS) as (keyof FeedFilters)[]).filter((k) => filters[k]);
  if (!entries.length) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {entries.map((k) => (
        <button
          key={k}
          type="button"
          onClick={() => router.push(`/feed${filtersToQuery({ ...filters, [k]: "" })}`)}
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs"
        >
          <span className="text-muted-foreground">{FILTER_LABELS[k]}:</span>
          <span className="font-medium">
            {k === "version" ? `v${filters[k]}` : k === "category" ? filters[k].replace("-", " ") : filters[k]}
          </span>
          <X className="size-3" aria-label={`Remove ${FILTER_LABELS[k]} filter`} />
        </button>
      ))}
      <Link href="/feed" className="text-xs font-medium text-muted-foreground hover:text-foreground hover:underline">
        Clear all
      </Link>
    </div>
  );
}

export function FeedSkeleton() {
  return (
    <div className="w-full space-y-4">
      {[0, 1].map((i) => (
        <div key={i} className="h-[520px] animate-pulse rounded-2xl border border-border bg-muted/40" />
      ))}
    </div>
  );
}
