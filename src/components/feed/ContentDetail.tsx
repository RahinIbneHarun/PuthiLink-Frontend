"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Pause, Play } from "lucide-react";
import { FeedIcon } from "@/components/feed/FeedIcon";
import { CommentsSection } from "@/components/feed/CommentsSection";
import { CreatorAvatar } from "@/components/feed/CreatorAvatar";
import { FollowButton } from "@/components/feed/FollowButton";
import { InsightsDialog } from "@/components/feed/InsightsDialog";
import { ReactionBar } from "@/components/feed/ReactionBar";
import { ShareDialog, sharePost } from "@/components/feed/ShareDialog";
import { VersionBadge } from "@/components/feed/VersionBadge";
import { useGetPostQuery } from "@/features/posts/postsApi";
import { useGetProfileQuery } from "@/features/profile/profileApi";
import type { FeedCreator } from "@/interfaces/feed.interface";
import { postToFeedPost } from "@/lib/feed/adapters";
import { filtersToQuery, formatDuration } from "@/lib/feed/utils";
import { useCurrentUserId } from "@/lib/feed/use-creators";
import { useWatchTimer } from "@/lib/feed/use-watch-timer";
import { cn } from "@/lib/utils";
import { PostAttachments } from "@/components/profile/PostAttachments";

/** Single post view: taxonomy, cover stage, timer, reactions and comments. */
export function ContentDetail({ id }: { id: string }) {
  const { data: rawPost, isLoading: postLoading, isError: postError, refetch } = useGetPostQuery(id);
  const post = rawPost ? postToFeedPost(rawPost) : undefined;
  const { data: authorProfile } = useGetProfileQuery(post?.creatorId ?? "", {
    skip: !post?.creatorId,
  });
  const currentUserId = useCurrentUserId();
  const isMine = post?.creatorId === currentUserId;
  const { activeSeconds, paused } = useWatchTimer(post?.id);
  const [shareOpen, setShareOpen] = useState(false);
  const [insightsOpen, setInsightsOpen] = useState(false);
  const [simValue, setSimValue] = useState(50);

  if (postError) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-dashed border-border p-12 text-center">
        <h1 className="font-semibold">Couldn&apos;t load this content</h1>
        <p className="mt-1 text-sm text-muted-foreground">Check your connection and the API, then try again.</p>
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

  if (!post) {
    if (postLoading) {
      return <div className="mx-auto h-64 max-w-2xl animate-pulse rounded-2xl bg-muted/40" aria-busy="true" />;
    }
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-dashed border-border p-12 text-center">
        <h1 className="font-semibold">Content not found</h1>
        <p className="mt-1 text-sm text-muted-foreground">It may have been removed by the creator.</p>
        <Link href="/feed" className="mt-4 inline-block text-sm font-medium underline">
          Back to feed
        </Link>
      </div>
    );
  }

  const creator: FeedCreator = {
    id: authorProfile?.id || post.creatorId,
    name: authorProfile?.name || "Creator",
    handle:
      authorProfile?.handle ||
      (authorProfile?.name || "creator").toLowerCase().replace(/[^a-z0-9]+/g, ""),
    avatarUrl: authorProfile?.avatarUrl || undefined,
    headline: authorProfile?.bio || authorProfile?.field || "",
    verified: false,
  };

  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <Link href={`/feed${filtersToQuery({ subject: post.subject })}`} className="text-muted-foreground hover:underline">
          {post.subject}
        </Link>
        <span className="text-muted-foreground">/</span>
        <Link href={`/feed${filtersToQuery({ chapter: post.chapter })}`} className="font-medium hover:underline">
          [{post.chapter}]
        </Link>
        <span className="text-muted-foreground">•</span>
        <Link href={`/feed${filtersToQuery({ topic: post.topic })}`} className="font-medium hover:underline">
          ({post.topic})
        </Link>
        <VersionBadge post={post} />
      </div>

      {post.title && (
        <h1 className="text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">{post.title}</h1>
      )}

      <div className="flex items-center gap-3">
        <Link href={`/feed/creator/${creator.id}`}>
          <CreatorAvatar creator={creator} size={40} />
        </Link>
        <div className="min-w-0 flex-1">
          <Link href={`/feed/creator/${creator.id}`} className="flex items-center gap-1 text-sm font-semibold hover:underline">
            {creator.name}
            {creator.verified && <FeedIcon name="approved" label="Verified" />}
          </Link>
          <p className="truncate text-xs text-muted-foreground">{creator.headline}</p>
        </div>
        {!isMine && <FollowButton creatorId={creator.id} />}
      </div>

      {/* Interactive simulation stage (sample posts) / cover image (your own posts) */}
      {post.coverUrl && (
      <section
        aria-label={isMine ? "Cover image" : "Interactive simulation"}
        className={cn(
          "relative overflow-hidden rounded-2xl border border-border bg-muted",
          post.coverAspect === "4:3" ? "aspect-[4/3]" : "aspect-video",
        )}
      >
        <Image src={post.coverUrl} alt="" fill priority sizes="(min-width: 768px) 768px, 100vw" className="object-cover" />
        {!isMine && (
        <div className="absolute inset-x-3 bottom-3 rounded-xl bg-black/65 p-3 text-white backdrop-blur">
          <label htmlFor="sim" className="flex items-center justify-between text-xs font-medium">
            <span>Simulation parameter</span>
            <span className="tabular-nums">{simValue}</span>
          </label>
          <input
            id="sim"
            type="range"
            min={0}
            max={100}
            value={simValue}
            onChange={(e) => setSimValue(Number(e.target.value))}
            className="mt-2 w-full accent-white"
          />
        </div>
        )}
      </section>
      )}

      <div
        className={cn(
          "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium",
          paused ? "border-amber-500/40 text-amber-700 dark:text-amber-300" : "border-emerald-500/40 text-emerald-700 dark:text-emerald-300",
        )}
        role="status"
        title="Active reading time counted toward this post's insights"
      >
        {paused ? <Pause className="size-3" /> : <Play className="size-3" />}
        {paused ? "Timer paused — inactive" : "Reading"} · {formatDuration(activeSeconds)}
      </div>

      <div className="prose prose-sm max-w-none text-foreground dark:prose-invert sm:prose-base">
        {!isMine && <p className="max-w-prose text-base leading-relaxed text-muted-foreground">{post.excerpt}</p>}
        {post.body && <p className="max-w-prose whitespace-pre-wrap text-base leading-relaxed">{post.body}</p>}
      </div>

      {post.attachments && post.attachments.length > 0 && <PostAttachments attachments={post.attachments} />}

      <div className="space-y-3 border-t border-border pt-4">
        <ReactionBar post={post} />
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => sharePost(post, () => setShareOpen(true))}
            className="inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <FeedIcon name="share" /> Share
          </button>
          <button
            type="button"
            onClick={() => setInsightsOpen(true)}
            className="inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <FeedIcon name="insights-2" className="size-5" /> Insights
          </button>
        </div>
      </div>

      <section aria-labelledby="comments-heading" className="space-y-3 border-t border-border pt-4">
        <h2 id="comments-heading" className="text-sm font-semibold">
          Comments
        </h2>
        <CommentsSection postId={post.id} postTitle={post.title} previewCount={5} />
      </section>

      <ShareDialog post={post} open={shareOpen} onOpenChange={setShareOpen} />
      <InsightsDialog post={post} open={insightsOpen} onOpenChange={setInsightsOpen} />
    </article>
  );
}
