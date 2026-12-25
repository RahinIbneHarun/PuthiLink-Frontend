"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useSetReactionMutation } from "@/features/posts/postsApi";
import { UI_TO_API_REACTION } from "@/lib/feed/adapters";
import { useReactionCounts } from "@/lib/feed/use-posts";
import type { FeedPost, ReactionType } from "@/interfaces/feed.interface";
import { AnimatedCount } from "./AnimatedCount";
import { FeedIcon, type FeedIconName } from "./FeedIcon";

export const REACTIONS: { type: ReactionType; icon: FeedIconName; label: string }[] = [
  { type: "gold", icon: "excellence", label: "Gold" },
  { type: "diamond", icon: "luxury", label: "Diamond" },
  { type: "clap", icon: "clap", label: "Clap" },
  { type: "sad", icon: "face", label: "Sad" },
];

export function ReactionBar({ post }: { post: FeedPost }) {
  const { counts, mine } = useReactionCounts(post);
  const [setReaction] = useSetReactionMutation();

  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Reactions">
      {REACTIONS.map(({ type, icon, label }) => {
        const active = mine === type;
        return (
          <motion.button
            key={type}
            type="button"
            whileTap={{ scale: 0.9 }}
            // Clicking the active reaction removes it (DELETE /posts/:id/react).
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
              "inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-colors",
              active
                ? "border-foreground/30 bg-foreground/10 text-foreground"
                : "border-border text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <motion.span
              aria-hidden
              animate={active ? { scale: [1, 1.35, 1] } : { scale: 1 }}
              transition={{ duration: 0.3 }}
              className="flex leading-none"
            >
              <FeedIcon name={icon} className="size-[18px]" />
            </motion.span>
            <AnimatedCount value={counts[type]} />
          </motion.button>
        );
      })}
    </div>
  );
}
