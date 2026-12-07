"use client";

import { Check, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useGetFollowingQuery, useToggleFollowMutation } from "@/features/social/socialApi";

export function FollowButton({
  creatorId,
  className,
}: {
  creatorId: string;
  className?: string;
}) {
  const { data: following } = useGetFollowingQuery();
  const [toggleFollow] = useToggleFollowMutation();
  const isFollowing = Boolean(following?.includes(creatorId));

  return (
    <button
      type="button"
      // Optimistic: the mutation flips the list immediately and rolls back on failure.
      onClick={() => toggleFollow({ id: creatorId, following: isFollowing })}
      aria-pressed={isFollowing}
      className={cn(
        "inline-flex h-7 items-center gap-1 rounded-full px-3 text-xs font-semibold transition-colors",
        isFollowing
          ? "border border-border bg-transparent text-muted-foreground hover:border-destructive/40 hover:text-destructive"
          : "bg-primary text-primary-foreground hover:bg-primary/85",
        className,
      )}
    >
      {isFollowing ? <Check className="size-3.5" /> : <Plus className="size-3.5" />}
      {isFollowing ? "Following" : "Follow"}
    </button>
  );
}
