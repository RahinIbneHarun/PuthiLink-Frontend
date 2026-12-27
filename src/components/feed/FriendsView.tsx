"use client";

import { useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { useGetPeopleQuery } from "@/features/social/socialApi";
import type { FeedCreator } from "@/interfaces/feed.interface";
import { CreatorAvatar } from "./CreatorAvatar";
import { FollowButton } from "./FollowButton";

/** People directory & name search backed by GET /follows/people. */
export function FriendsView() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const trimmed = search.trim();
  const { data, isLoading, isError, refetch } = useGetPeopleQuery({
    page,
    limit: 20,
    ...(trimmed ? { search: trimmed } : {}),
  });

  const people = data?.items ?? [];
  const totalPages = data?.pagination.totalPages ?? 1;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">People</h1>
          <p className="text-sm text-muted-foreground">
            Discover creators and learners to follow.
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
            className="h-9 w-full rounded-full border border-border bg-background pl-9 pr-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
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
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-muted/40" aria-hidden />
          ))}
        </div>
      ) : people.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          {trimmed ? `No people matching "${trimmed}".` : "No people found yet."}
        </div>
      ) : (
        <ul className="space-y-3">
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
                className="flex items-center gap-3 rounded-xl border border-border bg-card p-4"
              >
                <Link href={`/feed/creator/${person.id}`} className="shrink-0">
                  <CreatorAvatar creator={creator} size={44} />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/feed/creator/${person.id}`}
                    className="block truncate text-sm font-semibold hover:underline"
                  >
                    {name}
                  </Link>
                  {person.bio && (
                    <p className="truncate text-xs text-muted-foreground">{person.bio}</p>
                  )}
                </div>
                <FollowButton
                  creatorId={person.id}
                  initialFollowing={person.isFollowing}
                  className="shrink-0"
                />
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
