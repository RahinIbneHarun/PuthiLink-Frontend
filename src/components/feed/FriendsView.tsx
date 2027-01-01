"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { useSearchQuery } from "@/features/search/searchApi";
import { useGetPeopleQuery } from "@/features/social/socialApi";
import type { FeedCreator } from "@/interfaces/feed.interface";
import { CreatorAvatar } from "./CreatorAvatar";
import { FollowButton } from "./FollowButton";

/** People directory & name search backed by GET /follows/people. */
export function FriendsView() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const id = setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => clearTimeout(id);
  }, [search]);

  const trimmed = debouncedSearch;
  const hasSearch = trimmed.length > 0;

  // Backend throws 500 when `?search=` is passed to /follows/people, so route
  // non-empty queries through /search?type=people instead.
  const peopleQuery = useGetPeopleQuery({ page, limit: 10 }, { skip: hasSearch });
  const searchQuery = useSearchQuery(
    { q: trimmed, type: "people", page, limit: 10 },
    { skip: !hasSearch },
  );

  const isLoading = hasSearch ? searchQuery.isLoading || searchQuery.isFetching : peopleQuery.isLoading;
  const isError = hasSearch ? searchQuery.isError : peopleQuery.isError;
  const refetch = () => (hasSearch ? searchQuery.refetch() : peopleQuery.refetch());
  const people = hasSearch ? (searchQuery.data?.people?.data ?? []) : (peopleQuery.data?.items ?? []);
  const totalPages = hasSearch
    ? (searchQuery.data?.people?.pagination.totalPages ?? 1)
    : (peopleQuery.data?.pagination.totalPages ?? 1);

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-normal tracking-tight sm:text-3xl">People</h1>
          <p className="text-sm text-muted-foreground">
            Discover creators and learners to attach.
          </p>
        </div>

        <label className="relative block w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search people..."
            aria-label="Search people"
            className="h-9 w-full rounded-lg border border-border bg-card pl-9 pr-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </label>
      </div>

      {isError ? (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center">
          <p className="font-semibold">Couldn&apos;t load people</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Check your connection and try again.
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-4 inline-flex h-9 items-center rounded-full border border-border px-4 text-sm font-medium hover:bg-muted"
          >
            Retry
          </button>
        </div>
      ) : isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-44 animate-pulse rounded-xl border border-border bg-muted/40" aria-hidden />
          ))}
        </div>
      ) : people.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          {trimmed ? `No people matching "${trimmed}".` : "No people found yet."}
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {people.map((person) => {
            const name = [person.firstName, person.lastName].filter(Boolean).join(" ") || "User";
            const creator: FeedCreator = {
              id: person.id,
              name,
              handle: name.toLowerCase().replace(/[^a-z0-9]+/g, "") || person.id.slice(0, 8),
              avatarUrl: person.avatarUrl ?? undefined,
              headline: person.bio ?? "",
              verified: false,
              isFollowing: person.isFollowing,
            };
            return (
              <li
                key={person.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-5 shadow-xs transition-shadow duration-150 hover:shadow-md"
              >
                <div className="flex items-start gap-3">
                  <Link href={`/feed/creator/${person.id}`} className="shrink-0">
                    <CreatorAvatar creator={creator} size={48} />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/feed/creator/${person.id}`}
                      className="block truncate text-sm font-semibold text-foreground hover:underline"
                    >
                      {name}
                    </Link>
                    <p className="truncate font-mono text-xs text-muted-foreground">@{creator.handle}</p>
                    {person.bio && (
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                        {person.bio}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-border/60 pt-3">
                  <Link
                    href={`/feed/creator/${person.id}`}
                    className="text-xs font-medium text-muted-foreground hover:text-foreground hover:underline"
                  >
                    View profile
                  </Link>
                  <FollowButton
                    creatorId={person.id}
                    initialFollowing={person.isFollowing}
                    className="shrink-0"
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 text-sm">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-full border border-border px-4 py-1.5 font-medium hover:bg-muted disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-xs text-muted-foreground">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-full border border-border px-4 py-1.5 font-medium hover:bg-muted disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
