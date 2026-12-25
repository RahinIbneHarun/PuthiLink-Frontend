
"use client";

import { Suspense } from "react";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { FeedSkeleton, Newsfeed } from "@/components/feed/Newsfeed";
import { useGetFeedQuery, useGetRecentFollowingQuery, useGetTopCreatorsQuery } from "@/features/feed/feedApi";

export default function FeedPage() {

  //Get all feed items
  const { data: allPosts, isLoading, isError } = useGetFeedQuery({
    page: 1,
    limit: 15,
  });

  // Get only posts from followed users
  const { data: post } = useGetFeedQuery({
    page: 1,
    filters: {
      type: "post",
      source: "following",
    },
  });

  //Get sidebar data
  const { data: topCreators } = useGetTopCreatorsQuery();

  const { data: recentFollowing } = useGetRecentFollowingQuery();

  return (
    <>
      <h1>This is Feed </h1>
    </>
    // <ErrorBoundary>
    //   <Suspense fallback={<FeedSkeleton />}>
    //     <Newsfeed />
    //   </Suspense>
    // </ErrorBoundary>
  );
}
