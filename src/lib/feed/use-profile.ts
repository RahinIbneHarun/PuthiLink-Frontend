"use client";

import { useMemo } from "react";
import { useGetPostsQuery } from "@/features/posts/postsApi";
import { useGetProfileQuery } from "@/features/profile/profileApi";
import type { FeedPost } from "@/interfaces/feed.interface";
import type { Profile } from "@/interfaces/profile.interface";
import { useCurrentUserId } from "./use-creators";

/** The signed-in user's profile (undefined until auth and the profile have loaded). */
export function useMyProfile(): Profile | undefined {
  const userId = useCurrentUserId();
  const { data } = useGetProfileQuery(userId, { skip: !userId });
  return data;
}

/** The signed-in user's posts, drawn from the shared feed cache. */
export function useMyPosts(): FeedPost[] {
  const profile = useMyProfile();
  const { data } = useGetPostsQuery();
  const profileId = profile?.id;
  return useMemo(
    () => (data ?? []).filter((p) => p.creatorId === profileId),
    [data, profileId],
  );
}
