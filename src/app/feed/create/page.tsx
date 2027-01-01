import { Suspense } from "react";
import { CreateRequestStudio } from "@/components/feed/CreateRequestStudio";

export default function CreatePostPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/40" />}>
      <CreateRequestStudio />
    </Suspense>
  );
}
