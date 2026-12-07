"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useGetPostsQuery } from "@/features/posts/postsApi";
import { useGetFollowingQuery } from "@/features/social/socialApi";
import { cn } from "@/lib/utils";
import { useCreator, useCreatorMap } from "@/lib/feed/use-creators";
import { CreatorAvatar } from "./CreatorAvatar";
import { FeedIcon } from "./FeedIcon";
import { SidebarPanel } from "./SidebarPanel";

const rowCls =
  "-mx-2 flex items-center justify-between gap-3 rounded-md px-2 py-1.5 transition-colors hover:bg-muted";

/** Wide-desktop (≥1280px) right rail: Following and Top Creators cards. */
export function RightSidebar() {
  const { data: followingIds } = useGetFollowingQuery();
  const { data: posts } = useGetPostsQuery();
  const creatorById = useCreatorMap();

  // Creators ranked by how many posts they have in the feed.
  const topCreators = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of posts ?? []) counts.set(p.creatorId, (counts.get(p.creatorId) ?? 0) + 1);
    return [...counts.entries()]
      .map(([id, count]) => ({ id, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [posts]);

  return (
    <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-64 shrink-0 space-y-4 overflow-y-auto py-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden xl:block">
      <SidebarPanel title="Following">
        <ul className="text-sm">
          {(followingIds ?? []).map((id) => (
            <li key={id}>
              <FollowingRow id={id} />
            </li>
          ))}
          {(followingIds ?? []).length === 0 && (
            <li className="px-2 py-1.5 text-xs text-muted-foreground">
              Follow creators to see them here.
            </li>
          )}
        </ul>
      </SidebarPanel>

      <SidebarPanel title="Top creators" icon={<FeedIcon name="crown" />}>
        <ul className="text-sm">
          {topCreators.map(({ id, count }) => (
            <li key={id}>
              <Link href={`/feed/creator/${id}`} className={rowCls}>
                <span className="truncate">{creatorById.get(id)?.name ?? "Creator"}</span>
                <span className="shrink-0 text-muted-foreground tabular-nums">{count}</span>
              </Link>
            </li>
          ))}
        </ul>
      </SidebarPanel>
    </aside>
  );
}

function FollowingRow({ id }: { id: string }) {
  const creator = useCreator(id);
  if (!creator) return null;
  return (
    <Link href={`/feed/creator/${id}`} className={cn(rowCls, "justify-start")}>
      <CreatorAvatar creator={creator} size={28} />
      <span className="truncate">{creator.name}</span>
    </Link>
  );
}
