"use client";

import type { ComponentType } from "react";
import { motion } from "framer-motion";
import { Angry, Frown, Heart, Laugh, ThumbsUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSetReactionMutation } from "@/features/posts/postsApi";
import { UI_TO_API_REACTION } from "@/lib/feed/adapters";
import { useReactionCounts } from "@/lib/feed/use-posts";
import type { FeedPost, ReactionType } from "@/interfaces/feed.interface";
import { AnimatedCount } from "./AnimatedCount";

export const REACTIONS: {
  type: ReactionType;
  icon: ComponentType<{ className?: string }>;
  color: string;
  label: string;
}[] = [
  { type: "like", icon: ThumbsUp, color: "text-sky-500", label: "Like" },
  { type: "love", icon: Heart, color: "text-rose-500", label: "Love" },
  { type: "haha", icon: Laugh, color: "text-amber-500", label: "Haha" },
  { type: "sad", icon: Frown, color: "text-indigo-500", label: "Sad" },
  { type: "angry", icon: Angry, color: "text-red-500", label: "Angry" },
];

export function ReactionBar({ post }: { post: FeedPost }) {
  const { counts, mine } = useReactionCounts(post);
  const [setReaction, { isLoading }] = useSetReactionMutation();

  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Reactions">
      {REACTIONS.map(({ type, icon: Icon, color, label }) => {
        const active = mine === type;
        return (
          <motion.button
            key={type}
            type="button"
            disabled={isLoading}
            whileTap={{ scale: 0.9 }}
            onClick={() =>
              setReaction({
                postId: post.id,
                reaction: active ? null : UI_TO_API_REACTION[type],
              })
            }
            aria-pressed={active}
            title={active ? `Remove ${label}` : label}
            aria-label={`${label}, ${counts[type]}`}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-colors disabled:opacity-60",
              active
                ? "border-foreground/30 bg-foreground/10 text-foreground"
                : "border-border text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <motion.span
              aria-hidden
              animate={active ? { scale: [1, 1.35, 1] } : { scale: 1 }}
              transition={{ duration: 0.3 }}
              className={cn("flex leading-none", active && color)}
            >
              <Icon className="size-4" />
            </motion.span>
            <AnimatedCount value={counts[type]} />
          </motion.button>
        );
      })}
    </div>
  );
}
