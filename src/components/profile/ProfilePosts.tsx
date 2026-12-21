"use client";

import { useState } from "react";
import { SquarePen } from "lucide-react";
import { PostCard } from "@/components/feed/PostCard";
import { useMyPosts } from "@/lib/profile/use-profile";

const PAGE = 5;

/** Your posts as the same cards you see in the feed. New posts are written with the box above. */
export function ProfilePosts() {
  const { posts, isLoading, isError } = useMyPosts();
  const [limit, setLimit] = useState(PAGE);
  const shown = posts.slice(0, limit);
  const more = posts.length - shown.length;

  return (
    <section aria-labelledby="profile-posts" className="space-y-4">
      <div className="theme-card flex items-center gap-2 px-5 py-3.5">
        <SquarePen className="h-4 w-4 text-pink-500 dark:text-pink-400" />
        <h2 id="profile-posts" className="text-sm font-semibold text-black dark:text-white">
          Posts
          {posts.length > 0 && (
            <span className="ml-1.5 font-normal text-black/50 dark:text-white/40">({posts.length})</span>
          )}
        </h2>
      </div>

      {isLoading ? (
        <div className="theme-card h-32 animate-pulse" aria-hidden />
      ) : isError ? (
        <p role="alert" className="theme-card px-6 py-10 text-center text-sm text-black/60 dark:text-white/40">
          Couldn’t load your posts. Check the API and refresh.
        </p>
      ) : posts.length === 0 ? (
        <p className="theme-card px-6 py-10 text-center text-sm text-black/60 dark:text-white/40">
          You haven’t posted anything yet. Use the box above to share your first post.
        </p>
      ) : (
        <>
          {shown.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
          {more > 0 && (
            <button
              type="button"
              onClick={() => setLimit((n) => n + PAGE)}
              className="theme-card block w-full px-5 py-3 text-center text-sm font-medium text-black/70 hover:underline dark:text-white/60"
            >
              Show more ({more} left)
            </button>
          )}
        </>
      )}
    </section>
  );
}
