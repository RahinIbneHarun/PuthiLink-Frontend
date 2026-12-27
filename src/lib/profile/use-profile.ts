"use client";

import { useMemo } from "react";
import { useGetPostsQuery } from "@/features/posts/postsApi";
import { useGetMyProfileQuery } from "@/features/profile/profileApi";
import type { FeedCreator, FeedPost } from "@/interfaces/feed.interface";
import { postToFeedPost } from "@/lib/feed/adapters";
import { useCurrentUserId } from "@/lib/feed/use-creators";

const EMPTY_POSTS: FeedPost[] = [];

/**
 * The signed-in user's profile with its request state, so components can
 * tell "still loading" apart from "failed" (no more endless skeletons).
 */
export function useMyProfile() {
  const { data, isLoading, isError, error, refetch } = useGetMyProfileQuery();
  const status = (error as { status?: unknown } | undefined)?.status;
  return {
    profile: data,
    isLoading,
    isError,
    /** 401/403 — the session is gone; the UI should offer a login link. */
    isUnauthorized: status === 401 || status === 403,
    refetch,
  };
}

/** The signed-in user's posts, newest first. */
export function useMyPosts() {
  const { profile, isError: profileError } = useMyProfile();
  const currentUserId = useCurrentUserId();
  const userId = profile?.id || currentUserId;
  const { data, isLoading, isError } = useGetPostsQuery({ page: 1, limit: 50 }, { skip: !userId });

  const posts = useMemo<FeedPost[]>(() => {
    if (!data?.items || !userId) return EMPTY_POSTS;
    const name = profile?.name || "You";
    const author: FeedCreator = {
      id: userId,
      name,
      handle: profile?.handle || name.toLowerCase().replace(/[^a-z0-9]+/g, "") || "you",
      avatarUrl: profile?.avatarUrl || undefined,
      headline: profile?.bio || profile?.field || "",
      verified: false,
    };
    return data.items
      .filter((p) => p.userId === userId)
      .map((p) => ({ ...postToFeedPost(p), author }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [data, profile, userId]);

  return {
    posts,
    isLoading: (!userId && !profileError) || isLoading,
    isError: profileError || isError,
  };
}
