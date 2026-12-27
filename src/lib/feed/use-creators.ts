"use client";

import { useMemo } from "react";
import { useGetMeQuery } from "@/features/auth/authApi";
import { useGetPeopleQuery } from "@/features/social/socialApi";
import type { FeedCreator } from "@/interfaces/feed.interface";

const EMPTY_CREATORS: FeedCreator[] = [];

/** Every creator/person from GET /follows/people. */
export function useCreators(): FeedCreator[] {
  const { data } = useGetPeopleQuery({ page: 1, limit: 50 });
  return useMemo(() => {
    if (!data?.items.length) return EMPTY_CREATORS;
    return data.items.map((p) => {
      const name = `${p.firstName} ${p.lastName}`.trim() || "Unknown";
      const handle = name.toLowerCase().replace(/[^a-z0-9]+/g, "") || p.id.slice(0, 8);
      return {
        id: p.id,
        name,
        handle,
        avatarUrl: p.avatarUrl ?? undefined,
        headline: p.bio ?? "",
        verified: false,
      };
    });
  }, [data]);
}

/** id → creator lookup for list rendering (hooks may not be called inside `.map`). */
export function useCreatorMap(): Map<string, FeedCreator> {
  const creators = useCreators();
  return useMemo(() => new Map(creators.map((c) => [c.id, c])), [creators]);
}

/** A single creator by id. */
export function useCreator(id: string | undefined): FeedCreator | undefined {
  const creators = useCreators();
  if (!id) return undefined;
  return creators.find((c) => c.id === id);
}

/** The signed-in user's id. */
export function useCurrentUserId(): string {
  const { data } = useGetMeQuery();
  return data?.id ?? "";
}
