"use client";

import { useMemo, useState } from "react";
import { SquarePen } from "lucide-react";
import { PostCard } from "@/components/feed/PostCard";
import type { ContentCategory } from "@/interfaces/feed.interface";
import { useMyPosts } from "@/lib/profile/use-profile";
import { cn } from "@/lib/utils";

const PAGE = 5;

const CATEGORIES: { value: "all" | ContentCategory; label: string }[] = [
  { value: "all", label: "All" },
  { value: "academic", label: "Academic" },
  { value: "non-academic", label: "Non-Academic" },
];

/** Your posts as the same cards you see in the feed, filterable by category and topic. */
export function ProfilePosts() {
  const { posts, isLoading, isError } = useMyPosts();
  const [category, setCategory] = useState<"all" | ContentCategory>("all");
  const [topic, setTopic] = useState("All");
  const [limit, setLimit] = useState(PAGE);

  const topics = useMemo(() => {
    const set = new Set<string>();
    for (const p of posts) {
      if (p.topic?.trim()) set.add(p.topic.trim());
    }
    return ["All", ...Array.from(set).sort()];
  }, [posts]);

  const filtered = useMemo(
    () =>
      posts.filter((p) => {
        if (category !== "all" && p.category !== category) return false;
        if (topic !== "All" && p.topic !== topic) return false;
        return true;
      }),
    [posts, category, topic],
  );

  const shown = filtered.slice(0, limit);
  const more = filtered.length - shown.length;

  return (
    <section aria-labelledby="profile-posts" className="space-y-4">
      <div className="theme-card space-y-3 px-5 py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SquarePen className="h-4 w-4 text-pink-500 dark:text-pink-400" />
            <h2 id="profile-posts" className="text-sm font-semibold text-foreground">
              Posts
              {filtered.length > 0 && (
                <span className="ml-1.5 font-normal text-muted-foreground">({filtered.length})</span>
              )}
            </h2>
          </div>

          {posts.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by category">
              {CATEGORIES.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => {
                    setCategory(c.value);
                    setLimit(PAGE);
                  }}
                  aria-pressed={category === c.value}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                    category === c.value
                      ? "border-transparent bg-primary text-primary-foreground"
                      : "border-border text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {c.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {topics.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by topic">
            {topics.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setTopic(t);
                  setLimit(PAGE);
                }}
                aria-pressed={topic === t}
                className={cn(
                  "rounded-full border px-2.5 py-0.5 text-xs transition-colors",
                  topic === t
                    ? "border-transparent bg-foreground text-background"
                    : "border-border text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {t}
              </button>
            ))}
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="theme-card h-32 animate-pulse" aria-hidden />
      ) : isError ? (
        <p role="alert" className="theme-card px-6 py-10 text-center text-sm text-muted-foreground">
          Couldn’t load your posts. Check the API and refresh.
        </p>
      ) : posts.length === 0 ? (
        <p className="theme-card px-6 py-10 text-center text-sm text-muted-foreground">
          You haven’t posted anything yet. Use the box above to share your first post.
        </p>
      ) : filtered.length === 0 ? (
        <div className="theme-card px-6 py-10 text-center text-sm text-muted-foreground">
          <p>No posts match this filter.</p>
          <button
            type="button"
            onClick={() => {
              setCategory("all");
              setTopic("All");
              setLimit(PAGE);
            }}
            className="mt-3 inline-flex h-8 items-center rounded-full border border-border px-4 text-xs font-medium text-foreground hover:bg-muted"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <>
          {shown.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
          {more > 0 && (
            <button
              type="button"
              onClick={() => setLimit((n) => n + PAGE)}
              className="theme-card block w-full px-5 py-3 text-center text-sm font-medium text-foreground/85 hover:underline"
            >
              Show more ({more} left)
            </button>
          )}
        </>
      )}
    </section>
  );
}
