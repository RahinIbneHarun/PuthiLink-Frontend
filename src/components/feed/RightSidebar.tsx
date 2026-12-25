"use client";

import Link from "next/link";
import { useGetRecentFollowingQuery, useGetTopCreatorsQuery } from "@/features/feed/feedApi";
import { FeedIcon } from "./FeedIcon";
import { SidebarPanel } from "./SidebarPanel";

const rowCls =
  "-mx-2 flex items-center justify-between gap-3 rounded-md px-2 py-1.5 transition-colors hover:bg-muted";

/** Wide-desktop (≥1280px) right rail: Recent Following and Top Creators cards. */
export function RightSidebar() {
  const { data: recentFollowing } = useGetRecentFollowingQuery();
  const { data: topCreators } = useGetTopCreatorsQuery();

  return (
    <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-64 shrink-0 space-y-4 overflow-y-auto py-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden xl:block">
      <SidebarPanel title="Following">
        <ul className="text-sm">
          {(recentFollowing ?? []).map((u) => {
            const name = [u.firstName, u.lastName].filter(Boolean).join(" ") || "Creator";
            return (
              <li key={u.id}>
                <Link href={`/feed/creator/${u.id}`} className={rowCls}>
                  <span className="truncate">{name}</span>
                </Link>
              </li>
            );
          })}
          {(recentFollowing ?? []).length === 0 && (
            <li className="px-2 py-1.5 text-xs text-muted-foreground">
              Follow creators to see them here.
            </li>
          )}
        </ul>
      </SidebarPanel>

      <SidebarPanel title="Top creators" icon={<FeedIcon name="crown" />}>
        <ul className="text-sm">
          {(topCreators ?? []).map((c) => {
            const name = [c.firstName, c.lastName].filter(Boolean).join(" ") || "Creator";
            return (
              <li key={c.id}>
                <Link href={`/feed/creator/${c.id}`} className={rowCls}>
                  <span className="truncate">{name}</span>
                  <span className="shrink-0 text-muted-foreground tabular-nums">{c.totalReactions}</span>
                </Link>
              </li>
            );
          })}
          {(topCreators ?? []).length === 0 && (
            <li className="px-2 py-1.5 text-xs text-muted-foreground">
              No top creators yet.
            </li>
          )}
        </ul>
      </SidebarPanel>
    </aside>
  );
}
