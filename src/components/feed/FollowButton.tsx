"use client";

import { Plus, UserMinus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useGetFollowStatusQuery, useToggleFollowMutation } from "@/features/social/socialApi";

export function FollowButton({
  creatorId,
  initialFollowing,
  className,
}: {
  creatorId: string;
  initialFollowing?: boolean;
  className?: string;
}) {
  const { data: followStatus } = useGetFollowStatusQuery(creatorId, {
    skip: !creatorId,
  });
  const [toggleFollow, { isLoading }] = useToggleFollowMutation();

  const isFollowing = followStatus ? followStatus.isFollowing : Boolean(initialFollowing);

  return (
    <button
      type="button"
      disabled={isLoading}
      onClick={() => toggleFollow({ id: creatorId, following: isFollowing })}
      aria-pressed={isFollowing}
      className={cn(
        "inline-flex h-7 items-center gap-1 rounded-full px-3 text-xs font-semibold transition-colors disabled:opacity-60",
        isFollowing
          ? "border border-border bg-transparent text-muted-foreground hover:border-destructive/40 hover:text-destructive"
          : "bg-primary text-primary-foreground hover:bg-primary/85",
        className,
      )}
    >
      {isFollowing ? <UserMinus className="size-3.5" /> : <Plus className="size-3.5" />}
      {isFollowing ? "Unattach" : "Attach"}
    </button>
  );
}
