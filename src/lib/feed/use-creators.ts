"use client";

import { useMemo } from "react";
import { useGetMeQuery } from "@/features/auth/authApi";
import { useGetCreatorsQuery } from "@/features/social/socialApi";
import type { FeedCreator } from "@/interfaces/feed.interface";

const EMPTY_CREATORS: FeedCreator[] = [];

/** Every creator the API knows about (replaces the old static `CREATORS` list). */
export function useCreators(): FeedCreator[] {
  const { data } = useGetCreatorsQuery();
  return data ?? EMPTY_CREATORS;
}

/** id → creator lookup for list rendering (hooks may not be called inside `.map`). */
export function useCreatorMap(): Map<string, FeedCreator> {
  const creators = useCreators();
  return useMemo(() => new Map(creators.map((c) => [c.id, c])), [creators]);
}

/** A single creator by id (replaces the old `getCreator(id)` helper). */
export function useCreator(id: string | undefined): FeedCreator | undefined {
  const creators = useCreators();
  if (!id) return undefined;
  return creators.find((c) => c.id === id);
}

/** The signed-in user's id (replaces the old `CURRENT_USER_ID` constant). */
export function useCurrentUserId(): string {
  const { data } = useGetMeQuery();
  return data?.id ?? "";
}
