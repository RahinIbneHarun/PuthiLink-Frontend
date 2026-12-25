"use client";

import { useMemo } from "react";
import { useGetPostsQuery } from "@/features/posts/postsApi";
import { useGetMyProfileQuery } from "@/features/profile/profileApi";
import type { FeedPost } from "@/interfaces/feed.interface";
import { postToFeedPost } from "@/lib/feed/adapters";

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
  const { data, isLoading, isError } = useGetPostsQuery({ page: 1, limit: 50 }, { skip: !profile?.id });
  const posts = useMemo<FeedPost[]>(() => {
    if (!data?.items || !profile?.id) return EMPTY_POSTS;
    return data.items
      .filter((p) => p.userId === profile.id)
      .map(postToFeedPost)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [data, profile]);

  return {
    posts,
    isLoading: (!profile && !profileError) || isLoading,
    isError: profileError || isError,
  };
}
