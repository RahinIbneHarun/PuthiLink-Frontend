"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, FileText, Hash, Loader2, Users } from "lucide-react";
import { useSearchQuery } from "@/features/search/searchApi";

/** Debounced global search results dropdown backed by GET /search. */
export function GlobalSearchDropdown({
  query,
  open,
  onSelect,
}: {
  query: string;
  open: boolean;
  onSelect: () => void;
}) {
  const [debounced, setDebounced] = useState(query.trim());

  useEffect(() => {
    const trimmed = query.trim();
    const t = setTimeout(() => setDebounced(trimmed), 250);
    return () => clearTimeout(t);
  }, [query]);

  const { data, isFetching, isError } = useSearchQuery(
    { q: debounced, type: "all", page: 1, limit: 5 },
    { skip: !open || debounced.length < 1 },
  );

  if (!open || !query.trim()) return null;

  const people = data?.people?.data ?? [];
  const posts = data?.posts?.data ?? [];
  const requests = data?.requests?.data ?? [];
  const topics = data?.topics?.data ?? [];
  const hasAny = people.length > 0 || posts.length > 0 || requests.length > 0 || topics.length > 0;

  return (
    <div
      role="listbox"
      aria-label="Global search results"
      className="absolute left-0 right-0 top-12 z-50 max-h-[70vh] overflow-y-auto rounded-2xl border border-border bg-card p-2 text-card-foreground shadow-xl"
    >
      {isFetching && !data ? (
        <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          Searching…
        </div>
      ) : isError ? (
        <p className="px-3 py-4 text-center text-sm text-muted-foreground">
          Couldn&apos;t load search results.
        </p>
      ) : !hasAny ? (
        <p className="px-3 py-4 text-center text-sm text-muted-foreground">
          No results for &ldquo;{debounced || query.trim()}&rdquo;.
        </p>
      ) : (
        <div className="space-y-3 p-1">
          {people.length > 0 && (
            <section>
              <p className="flex items-center gap-1.5 px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <Users className="size-3.5" /> People
              </p>
              <ul className="space-y-0.5">
                {people.map((person) => {
                  const name = [person.firstName, person.lastName].filter(Boolean).join(" ") || "User";
                  return (
                    <li key={person.id}>
                      <Link
                        href={`/feed/creator/${person.id}`}
                        onClick={onSelect}
                        className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-muted"
                      >
                        <span className="truncate font-medium">{name}</span>
                        {person.bio && (
                          <span className="truncate text-xs text-muted-foreground">{person.bio}</span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {posts.length > 0 && (
            <section>
              <p className="flex items-center gap-1.5 px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <FileText className="size-3.5" /> Posts
              </p>
              <ul className="space-y-0.5">
                {posts.map((post) => (
                  <li key={post.id}>
                    <Link
                      href={`/feed/content/${post.id}`}
                      onClick={onSelect}
                      className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-muted"
                    >
                      <span className="truncate font-medium">{post.title}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">{post.topic}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {requests.length > 0 && (
            <section>
              <p className="flex items-center gap-1.5 px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <BookOpen className="size-3.5" /> Requests
              </p>
              <ul className="space-y-0.5">
                {requests.map((req) => (
                  <li key={req.id}>
                    <Link
                      href={`/feed?topic=${encodeURIComponent(req.topic)}`}
                      onClick={onSelect}
                      className="block rounded-lg px-2 py-1.5 text-sm hover:bg-muted"
                    >
                      <span className="block truncate font-medium">{req.topic}</span>
                      <span className="block truncate text-xs text-muted-foreground">{req.description}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {topics.length > 0 && (
            <section>
              <p className="flex items-center gap-1.5 px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <Hash className="size-3.5" /> Topics
              </p>
              <div className="flex flex-wrap gap-1.5 px-2 pt-0.5">
                {topics.map((t) => (
                  <Link
                    key={t.topic}
                    href={`/feed?topic=${encodeURIComponent(t.topic)}`}
                    onClick={onSelect}
                    className="rounded-full border border-border px-2.5 py-0.5 text-xs hover:bg-muted"
                  >
                    {t.topic} <span className="text-muted-foreground">({t.contentCount})</span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
