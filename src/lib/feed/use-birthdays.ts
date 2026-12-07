"use client";

import { useMemo, useSyncExternalStore } from "react";
import { useGetFriendListsQuery, useGetFollowingQuery } from "@/features/social/socialApi";
import type { FeedCreator } from "@/interfaces/feed.interface";
import { useAppSelector } from "@/hooks/redux";
import { useCreatorMap } from "./use-creators";

export interface UpcomingBirthday {
  creator: FeedCreator;
  daysAway: number;
}

const emptySubscribe = () => () => {};

/** Today's local calendar day as "y-m-d"; null during the server render. */
function localDayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

/**
 * Birthdays of friends and followed creators in the next `withinDays` days (0 = today).
 * The day comes from useSyncExternalStore so the server render never touches
 * the clock and the list refreshes on the first client render.
 */
export function useUpcomingBirthdays(withinDays = 30): UpcomingBirthday[] {
  const { data: friendLists } = useGetFriendListsQuery();
  const { data: following } = useGetFollowingQuery();
  const enabled = useAppSelector((s) => s.feedUi.birthdayReminders);
  const creatorById = useCreatorMap();
  const dayKey = useSyncExternalStore(emptySubscribe, localDayKey, () => null);

  return useMemo(() => {
    if (!dayKey || !enabled) return [];
    const [year, month, day] = dayKey.split("-").map(Number);
    const start = new Date(year, month - 1, day);
    const friendIds = friendLists?.friends ?? [];
    const followedIds = following ?? [];

    return Array.from(new Set([...friendIds, ...followedIds]))
      .map((id) => creatorById.get(id))
      .filter((c): c is FeedCreator => Boolean(c?.birthday))
      .map((creator) => {
        const [m, d] = creator.birthday!.split("-").map(Number);
        let next = new Date(year, m - 1, d);
        if (next < start) next = new Date(year + 1, m - 1, d);
        return { creator, daysAway: Math.round((next.getTime() - start.getTime()) / 86_400_000) };
      })
      .filter((b) => b.daysAway <= withinDays)
      .sort((a, b) => a.daysAway - b.daysAway);
  }, [dayKey, enabled, friendLists, following, creatorById, withinDays]);
}

export function useTodaysBirthdays() {
  return useUpcomingBirthdays(0);
}
