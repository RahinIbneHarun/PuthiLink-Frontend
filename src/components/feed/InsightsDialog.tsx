"use client";

import { Clock, Eye, Heart, MessageCircle, Users } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { FeedPost } from "@/interfaces/feed.interface";
import { formatDuration } from "@/lib/feed/utils";
import { useEffectiveInsights, usePostComments } from "@/lib/feed/use-posts";
import { FeedIcon } from "./FeedIcon";
import { REACTIONS } from "./ReactionBar";

export function InsightsDialog({
  post,
  open,
  onOpenChange,
}: {
  post: FeedPost;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const i = useEffectiveInsights(post);
  const commentCount = usePostComments(post.id).length;
  const totalReactions = Object.values(post.reactions).reduce((sum, n) => sum + n, 0);

  const stats = [
    {
      icon: Heart,
      label: "Total reactions",
      value: totalReactions.toLocaleString(),
      hint: "Across all reaction types",
    },
    {
      icon: MessageCircle,
      label: "Comments",
      value: commentCount.toLocaleString(),
      hint: "Discussion on this post",
    },
    {
      icon: Eye,
      label: "View count",
      value: i.viewCount.toLocaleString(),
      hint: i.viewCount > 0 ? `${i.uniqueViewers.toLocaleString()} unique viewers` : "Requires backend view tracking",
    },
    {
      icon: i.cumulativeSeconds > 0 ? Clock : Users,
      label: "Watch time",
      value: formatDuration(i.cumulativeSeconds),
      hint: i.viewCount > 0 ? `${formatDuration(i.valueAdd)} / view` : "Active reading duration",
    },
  ];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="center" className="p-0">
        <SheetHeader className="pb-2">
          <SheetTitle className="flex items-center gap-2">
            <FeedIcon name="analytic" className="size-5" /> Post insights
          </SheetTitle>
          <SheetDescription className="line-clamp-1">{post.title}</SheetDescription>
        </SheetHeader>

        <div className="grid grid-cols-2 gap-3 px-6 pb-4">
          {stats.map(({ icon: Icon, label, value, hint }) => (
            <div key={label} className="rounded-xl border border-border bg-muted/40 p-4">
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Icon className="size-3.5" /> {label}
              </p>
              <p className="mt-2 text-xl font-semibold tabular-nums tracking-tight">{value}</p>
              <p className="mt-1 text-xs leading-4 text-muted-foreground">{hint}</p>
            </div>
          ))}
        </div>

        <div className="px-6 pb-6">
          <p className="mb-2 text-xs font-medium text-muted-foreground">Reaction breakdown</p>
          <div className="flex flex-wrap gap-2">
            {REACTIONS.map(({ type, icon: Icon, color, label }) => (
              <span
                key={type}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium tabular-nums"
              >
                <Icon className={`size-3.5 ${color}`} />
                <span>{label}:</span>
                <span className="font-semibold">{post.reactions[type]}</span>
              </span>
            ))}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
