
"use client";

import { Suspense } from "react";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { FeedSkeleton, Newsfeed } from "@/components/feed/Newsfeed";

export default function FeedPage() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<FeedSkeleton />}>
        <Newsfeed />
      </Suspense>
    </ErrorBoundary>
  );
}
