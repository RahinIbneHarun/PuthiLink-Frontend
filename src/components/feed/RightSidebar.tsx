"use client";

import Link from "next/link";
import { useGetFeedQuery, useGetTopCreatorsQuery } from "@/features/feed/feedApi";
import { useGetPeopleQuery } from "@/features/social/socialApi";
import { FeedIcon } from "./FeedIcon";
import { SidebarPanel } from "./SidebarPanel";

const rowCls =
  "-mx-2 flex items-center justify-between gap-3 rounded-md px-2 py-1.5 transition-colors hover:bg-muted";

/** Wide-desktop (≥1280px) right rail: Attached users and Top Creators cards. */
export function RightSidebar() {
  const { data: peoplePage } = useGetPeopleQuery({ page: 1, limit: 10 });
  const { data: feedPage } = useGetFeedQuery({ page: 1 });
  const { data: topCreators } = useGetTopCreatorsQuery();

  const attachedById = new Map<string, { id: string; firstName: string; lastName: string }>();
  for (const u of peoplePage?.items ?? []) {
    if (u.isFollowing) attachedById.set(u.id, u);
  }
  for (const item of feedPage?.items ?? []) {
    if (item.author.isFollowing && !attachedById.has(item.author.id)) {
      attachedById.set(item.author.id, item.author);
    }
  }
  const attachedUsers = Array.from(attachedById.values());

  return (
    <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-64 shrink-0 space-y-4 overflow-y-auto py-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden xl:block">
      <SidebarPanel title="Attached">
        <ul className="text-sm">
          {attachedUsers.map((u) => {
            const name = [u.firstName, u.lastName].filter(Boolean).join(" ") || "Creator";
            return (
              <li key={u.id}>
                <Link href={`/feed/creator/${u.id}`} className={rowCls}>
                  <span className="truncate">{name}</span>
                </Link>
              </li>
            );
          })}
          {attachedUsers.length === 0 && (
            <li className="px-2 py-1.5 text-xs text-muted-foreground">
              Attach creators to see them here.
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
