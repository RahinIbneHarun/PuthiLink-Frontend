"use client";

import { useMemo } from "react";
import { useGetPostsQuery } from "@/features/posts/postsApi";
import { useGetPostCommentsQuery } from "@/features/social/socialApi";
import type { FeedComment, FeedPost, ReactionType } from "@/interfaces/feed.interface";
import { postToFeedPost } from "./adapters";

const EMPTY_POSTS: FeedPost[] = [];
const EMPTY_COMMENTS: FeedComment[] = [];

/** Every feed post (adapted from the paginated `postsApi.getPosts` endpoint). */
export function useAllPosts(): FeedPost[] {
  const { data } = useGetPostsQuery();
  return useMemo(() => (data?.items ? data.items.map(postToFeedPost) : EMPTY_POSTS), [data]);
}

/** Comments for one post, newest last (from `socialApi`). */
export function usePostComments(postId: string): FeedComment[] {
  const { data } = useGetPostCommentsQuery(postId);
  return data ?? EMPTY_COMMENTS;
}

/** Reaction totals plus the viewer's own reaction, derived from the post payload. */
export function useReactionCounts(post: FeedPost): {
  counts: Record<ReactionType, number>;
  mine: ReactionType | null;
} {
  return { counts: post.reactions, mine: post.myReaction ?? null };
}

/** Whether the viewer gets alerts for reactions and comments on this post. */
export function usePostNotifications(post: FeedPost): boolean {
  return Boolean(post.notify);
}

/** Server insights plus the value-add ratio (watch time ÷ views). */
export function useEffectiveInsights(post: FeedPost) {
  const i = post.insights;
  return {
    ...i,
    valueAdd: i.viewCount > 0 ? Math.round(i.cumulativeSeconds / i.viewCount) : 0,
  };
}
