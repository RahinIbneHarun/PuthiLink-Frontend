"use client";

import Link from "next/link";
import { FeedIcon } from "@/components/feed/FeedIcon";
import { CreatorAvatar } from "@/components/feed/CreatorAvatar";
import { FollowButton } from "@/components/feed/FollowButton";
import { PostCard } from "@/components/feed/PostCard";
import { useGetFeedQuery } from "@/features/feed/feedApi";
import { useGetProfileQuery } from "@/features/profile/profileApi";
import { useGetFollowStatusQuery } from "@/features/social/socialApi";
import type { FeedCreator } from "@/interfaces/feed.interface";
import { feedItemToFeedPost } from "@/lib/feed/adapters";
import { useCurrentUserId } from "@/lib/feed/use-creators";

/** A creator's public profile: header card plus their posts, newest first. */
export function CreatorProfile({ id }: { id: string }) {
  const { data: profile, isLoading, isError, refetch } = useGetProfileQuery(id, {
    refetchOnMountOrArgChange: true,
  });
  const { data: followStatus } = useGetFollowStatusQuery(id, {
    refetchOnMountOrArgChange: true,
  });
  const { data: feedPage } = useGetFeedQuery({ page: 1, limit: 50 });
  const currentUserId = useCurrentUserId();

  if (isError) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-dashed border-border p-12 text-center">
        <h1 className="font-semibold">Couldn&apos;t load this profile</h1>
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

  if (!profile) {
    if (isLoading) {
      return <div className="mx-auto h-64 max-w-2xl animate-pulse rounded-2xl bg-muted/40" aria-busy="true" />;
    }
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-dashed border-border p-12 text-center">
        <h1 className="font-semibold">Profile not found</h1>
        <Link href="/feed" className="mt-3 inline-block text-sm font-medium underline">
          Back to feed
        </Link>
      </div>
    );
  }

  const creator: FeedCreator = {
    id: profile.id || id,
    name: profile.name || "Creator",
    handle: profile.handle || (profile.name || "creator").toLowerCase().replace(/[^a-z0-9]+/g, ""),
    avatarUrl: profile.avatarUrl || undefined,
    headline: profile.bio || profile.field || "",
    verified: false,
  };

  const posts = (feedPage?.items ?? [])
    .map(feedItemToFeedPost)
    .filter((p) => p.creatorId === creator.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <div className="mx-auto max-w-[52rem] space-y-4">
      <section className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card p-6 text-center">
        <CreatorAvatar creator={creator} size={88} />
        <div>
          <h1 className="flex items-center justify-center gap-1.5 text-xl font-semibold">
            {creator.name}
            {creator.verified && <FeedIcon name="approved" className="size-5" label="Verified" />}
          </h1>
          <p className="text-sm text-muted-foreground">@{creator.handle}</p>
          {creator.headline && <p className="mt-2 text-sm">{creator.headline}</p>}
        </div>
        <p className="text-xs text-muted-foreground">
          {posts.length} post{posts.length === 1 ? "" : "s"}
        </p>
        {!followStatus?.isOwner && creator.id !== currentUserId && (
          <FollowButton
            creatorId={creator.id}
            initialFollowing={followStatus?.isFollowing}
            className="h-9 px-5 text-sm"
          />
        )}
      </section>

      {posts.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          {creator.name} hasn&apos;t posted anything yet.
        </p>
      ) : (
        posts.map((p) => <PostCard key={p.id} post={{ ...p, author: p.author ?? creator }} />)
      )}
    </div>
  );
}
