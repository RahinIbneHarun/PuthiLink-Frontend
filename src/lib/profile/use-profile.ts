"use client";

import { useGetUserPostsQuery } from "@/features/posts/postsApi";
import { useGetMyProfileQuery } from "@/features/profile/profileApi";
import type { FeedPost } from "@/interfaces/feed.interface";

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

/** The signed-in user's posts (GET /users/:id/posts), newest first. */
export function useMyPosts() {
  const { profile, isError: profileError } = useMyProfile();
  const { data, isLoading, isError } = useGetUserPostsQuery(profile?.id ?? "", { skip: !profile?.id });
  return {
    posts: data ?? EMPTY_POSTS,
    // Still waiting on either the profile or the posts themselves.
    isLoading: (!profile && !profileError) || isLoading,
    isError: profileError || isError,
  };
}
