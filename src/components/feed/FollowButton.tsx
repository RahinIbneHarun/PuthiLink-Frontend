"use client";

import { Check, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useGetUserFollowingQuery, useToggleFollowMutation } from "@/features/social/socialApi";
import { useCurrentUserId } from "@/lib/feed/use-creators";

export function FollowButton({
  creatorId,
  className,
}: {
  creatorId: string;
  className?: string;
}) {
  const currentUserId = useCurrentUserId();
  const { data: followingPage } = useGetUserFollowingQuery(
    { userId: currentUserId, page: 1, limit: 50 },
    { skip: !currentUserId },
  );
  const [toggleFollow, { isLoading }] = useToggleFollowMutation();

  const isFollowing = Boolean(
    followingPage?.items.some((row) => row.user.id === creatorId),
  );

  return (
    <button
      type="button"
      disabled={isLoading}
      onClick={() => toggleFollow({ id: creatorId, following: isFollowing })}
      aria-pressed={isFollowing}
      className={cn(
        "group inline-flex h-7 items-center gap-1 rounded-full px-3 text-xs font-semibold transition-colors disabled:opacity-60",
        isFollowing
          ? "border border-border bg-transparent text-muted-foreground hover:border-destructive/40 hover:text-destructive"
          : "bg-primary text-primary-foreground hover:bg-primary/85",
        className,
      )}
    >
      {isFollowing ? <Check className="size-3.5" /> : <Plus className="size-3.5" />}
      {isFollowing ? (
        <>
          <span className="group-hover:hidden">Following</span>
          <span className="hidden group-hover:inline">Unfollow</span>
        </>
      ) : (
        "Follow"
      )}
    </button>
  );
}
