"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Calendar, Clock, Home, MapPin, Pencil, Sparkles, UserRound } from "lucide-react";
import { CreatorAvatar } from "@/components/feed/CreatorAvatar";
import { FeedIcon } from "@/components/feed/FeedIcon";
import { FollowButton } from "@/components/feed/FollowButton";
import { PostCard } from "@/components/feed/PostCard";
import { AttachmentThumb } from "@/components/profile/PostAttachments";
import { ActivityDashboardCard } from "@/components/profile/ProfileDashboard";
import { useGetFeedQuery } from "@/features/feed/feedApi";
import { useGetProfileQuery } from "@/features/profile/profileApi";
import {
  type FollowUserRow,
  useGetFollowersQuery,
  useGetFollowStatusQuery,
  useGetUserFollowingQuery,
} from "@/features/social/socialApi";
import type { FeedCreator, PostAttachment } from "@/interfaces/feed.interface";
import { feedItemToFeedPost } from "@/lib/feed/adapters";
import { useCurrentUserId } from "@/lib/feed/use-creators";
import { attachmentKind } from "@/lib/profile/attachments";
import { cn } from "@/lib/utils";

type Tab = "posts" | "about";

const tabCls = (active: boolean) =>
  cn(
    "relative shrink-0 whitespace-nowrap rounded-lg px-4 py-3.5 text-sm font-semibold transition-colors",
    active
      ? "text-foreground after:absolute after:inset-x-3 after:bottom-0 after:h-[3px] after:rounded-full after:bg-foreground"
      : "text-muted-foreground hover:bg-muted hover:text-foreground",
  );

/** Public user profile matching the own-profile layout, driven dynamically by API data. */
export function CreatorProfile({ id }: { id: string }) {
  const [tab, setTab] = useState<Tab>("posts");
  const currentUserId = useCurrentUserId();

  const { data: profile, isLoading, isError, refetch } = useGetProfileQuery(id, {
    refetchOnMountOrArgChange: true,
  });
  const { data: followStatus } = useGetFollowStatusQuery(id, {
    refetchOnMountOrArgChange: true,
  });
  const [attachedLimit, setAttachedLimit] = useState(6);
  const { data: followersData } = useGetFollowersQuery({ userId: id, page: 1, limit: 1 });
  const {
    data: followingData,
    isLoading: followingLoading,
    isError: followingError,
  } = useGetUserFollowingQuery({ userId: id, page: 1, limit: attachedLimit });
  const { data: feedPage } = useGetFeedQuery({ page: 1, limit: 50 });

  const creatorId = profile?.id || id;
  const posts = useMemo(
    () =>
      (feedPage?.items ?? [])
        .map(feedItemToFeedPost)
        .filter((p) => p.creatorId === creatorId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [feedPage, creatorId],
  );

  const photos = useMemo<PostAttachment[]>(() => {
    const out: PostAttachment[] = [];
    for (const post of posts) {
      for (const a of post.attachments ?? []) {
        if (attachmentKind(a.type, a.url ?? a.name) === "image") out.push(a);
        if (out.length >= 6) return out;
      }
    }
    return out;
  }, [posts]);

  const totalReactions = useMemo(
    () =>
      posts.reduce(
        (sum, p) => sum + Object.values(p.reactions).reduce((a, b) => a + b, 0),
        0,
      ),
    [posts],
  );

  const weeklyActivity = useMemo(() => {
    const days: { date: string; day: string; count: number }[] = [];
    const byKey = new Map<string, number>();
    for (const p of posts) {
      const dt = new Date(p.createdAt);
      if (Number.isNaN(dt.getTime())) continue;
      const key = dt.toDateString();
      byKey.set(key, (byKey.get(key) ?? 0) + 1);
    }
    for (let i = 6; i >= 0; i--) {
      const dt = new Date();
      dt.setDate(dt.getDate() - i);
      const key = dt.toDateString();
      days.push({
        date: dt.toISOString().slice(0, 10),
        day: dt.toLocaleDateString(undefined, { weekday: "short" }),
        count: byKey.get(key) ?? 0,
      });
    }
    return days;
  }, [posts]);

  if (isError) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-dashed border-border p-12 text-center">
        <h1 className="font-semibold">Couldn&apos;t load this profile</h1>
        <p className="mt-1 text-sm text-muted-foreground">Check your connection and the API, then try again.</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="mt-4 inline-flex h-9 items-center rounded-full border border-border px-4 text-sm font-medium hover:bg-muted"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!profile) {
    if (isLoading) {
      return (
        <div className="w-full space-y-5 px-4 py-6 sm:px-6 lg:px-8" aria-busy="true">
          <div className="theme-card h-72 animate-pulse" />
          <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <div className="theme-card h-48 animate-pulse" />
            <div className="theme-card h-64 animate-pulse" />
          </div>
        </div>
      );
    }
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-dashed border-border p-12 text-center">
        <h1 className="font-semibold">Profile not found</h1>
        <Link href="/feed" className="mt-3 inline-block text-sm font-medium underline">
          Back to feed
        </Link>
      </div>
    );
  }

  const isOwner = Boolean(followStatus?.isOwner || (currentUserId && creatorId === currentUserId));
  const creator: FeedCreator = {
    id: creatorId,
    name: profile.name || "Creator",
    handle: profile.handle || (profile.name || "creator").toLowerCase().replace(/[^a-z0-9]+/g, ""),
    avatarUrl: profile.avatarUrl || undefined,
    headline: profile.bio || profile.field || "",
    verified: false,
    isFollowing: followStatus?.isFollowing,
  };

  const followerCount = followersData?.pagination.total ?? 0;
  const followingCount = followingData?.pagination.total ?? 0;
  const followingRows = followingData?.items ?? [];

  const infoRows = [
    profile.field ? { icon: Sparkles, label: "Field", value: profile.field } : null,
    profile.currentLocation ? { icon: MapPin, label: "Lives in", value: profile.currentLocation } : null,
    profile.homeLocation ? { icon: Home, label: "From", value: profile.homeLocation } : null,
    profile.timezone ? { icon: Clock, label: "Timezone", value: profile.timezone } : null,
    profile.birthday ? { icon: Calendar, label: "Birthday", value: profile.birthday } : null,
  ].filter((row): row is NonNullable<typeof row> => Boolean(row));

  const subtitle = [profile.field, `@${creator.handle}`].filter(Boolean).join(" · ");

  return (
    <div className="w-full space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header matching ProfileHeader */}
      <section className="theme-card overflow-hidden shadow-[0_24px_70px_rgba(15,23,42,0.28)] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.03)_inset,0_20px_80px_rgba(0,0,0,0.35)]">
        <div className="relative h-44 overflow-hidden bg-gradient-to-br from-gray-200 to-gray-300 dark:from-white/5 dark:to-white/10 sm:h-60 lg:h-72">
          {profile.coverUrl && (
            <Image
              src={profile.coverUrl}
              alt={`${creator.name}'s cover photo`}
              fill
              priority
              unoptimized
              sizes="(min-width: 1152px) 1100px, 100vw"
              className="object-cover"
            />
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-black/0 to-black/10" />
        </div>

        <div className="px-5 pb-4 sm:px-8">
          <div className="-mt-16 flex flex-col items-center gap-4 sm:-mt-20 sm:flex-row sm:items-start">
            <div className="relative z-10 size-32 shrink-0 overflow-hidden rounded-full border-4 border-card bg-gray-200 shadow-lg dark:bg-white/10 sm:size-40">
              {profile.avatarUrl ? (
                <Image
                  src={profile.avatarUrl}
                  alt={creator.name}
                  fill
                  unoptimized
                  sizes="160px"
                  className="object-cover"
                />
              ) : (
                <CreatorAvatar creator={creator} size={160} className="size-full text-3xl" />
              )}
            </div>

            <div className="relative z-10 min-w-0 flex-1 text-center sm:pt-[5.5rem] sm:text-left">
              <h1 className="flex flex-wrap items-center justify-center gap-2 text-2xl font-bold tracking-tight text-foreground sm:justify-start sm:text-3xl">
                {creator.name}
                {creator.verified && <FeedIcon name="approved" className="size-5" label="Verified" />}
                {!isOwner && followStatus?.isFollowing && (
                  <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                    Attached
                  </span>
                )}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
              <p className="mt-1 min-h-5 text-sm font-medium text-foreground/85">
                {followerCount} {followerCount === 1 ? "follower" : "followers"} · {followingCount} attached ·{" "}
                {posts.length} {posts.length === 1 ? "post" : "posts"}
              </p>
            </div>

            {isOwner ? (
              <Link
                href="/admin/profile"
                className="relative z-10 flex items-center gap-2 self-center rounded-full border border-border bg-transparent px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted sm:mt-24 sm:self-start"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit Profile
              </Link>
            ) : (
              <FollowButton
                creatorId={creator.id}
                initialFollowing={followStatus?.isFollowing}
                className="relative z-10 h-10 self-center px-5 text-sm sm:mt-24 sm:self-start"
              />
            )}
          </div>
        </div>

        <nav aria-label="Profile sections" className="flex overflow-x-auto border-t border-gray-200 px-2 dark:border-white/10 sm:px-5">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "posts"}
            onClick={() => setTab("posts")}
            className={tabCls(tab === "posts")}
          >
            Posts
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "about"}
            onClick={() => setTab("about")}
            className={tabCls(tab === "about")}
          >
            About
          </button>
        </nav>
      </section>

      {tab === "posts" ? (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          {/* Left sidebar cards */}
          <aside className="space-y-5">
            <section className="theme-card space-y-3 p-5">
              <h2 className="text-base font-semibold text-foreground">Intro</h2>
              {profile.bio ? (
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{profile.bio}</p>
              ) : (
                <p className="text-sm text-muted-foreground">No bio yet.</p>
              )}
              {infoRows.length > 0 && (
                <ul className="space-y-2 pt-1 text-sm">
                  {infoRows.map(({ icon: Icon, label, value }) => (
                    <li key={label} className="flex items-center gap-2.5 text-foreground/85">
                      <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <span className="truncate">{value}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <ActivityDashboardCard
              cards={[
                { label: "Posts", value: posts.length },
                { label: "Reactions", value: totalReactions },
                { label: "Followers", value: followerCount },
                { label: "Attached", value: followingCount },
              ]}
              weeklyActivity={weeklyActivity}
            />

            <section className="theme-card space-y-3 p-5">
              <h2 className="text-base font-semibold text-foreground">Photos</h2>
              {photos.length === 0 ? (
                <p className="text-sm text-muted-foreground">No photos yet.</p>
              ) : (
                <div className="grid grid-cols-3 gap-1.5 overflow-hidden rounded-xl">
                  {photos.map((photo) => (
                    <AttachmentThumb key={photo.id} attachment={photo} />
                  ))}
                </div>
              )}
            </section>

            <PeopleGridCard
              title="Attached"
              count={followingCount}
              rows={followingRows}
              isLoading={followingLoading}
              isError={followingError}
              emptyText="Not attached to anyone yet."
              expanded={attachedLimit > 6}
              onToggleExpand={() => setAttachedLimit((l) => (l > 6 ? 6 : 30))}
            />
          </aside>

          {/* Main posts column */}
          <div className="min-w-0 space-y-5">
            {posts.length === 0 ? (
              <p className="theme-card p-10 text-center text-sm text-muted-foreground">
                {creator.name} hasn&apos;t posted anything yet.
              </p>
            ) : (
              posts.map((p) => <PostCard key={p.id} post={{ ...p, author: p.author ?? creator }} />)
            )}
          </div>
        </div>
      ) : (
        <section className="theme-card space-y-4 p-6">
          <h2 className="text-base font-semibold text-foreground">About {creator.name}</h2>
          {profile.bio && (
            <p className="max-w-prose whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
              {profile.bio}
            </p>
          )}
          {infoRows.length === 0 && !profile.bio ? (
            <p className="text-sm text-muted-foreground">No details added yet.</p>
          ) : (
            <dl className="grid gap-3 sm:grid-cols-2">
              {infoRows.map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-start gap-3 rounded-xl border border-border p-3">
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0">
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className="truncate text-sm font-medium text-foreground">{value}</dd>
                  </div>
                </div>
              ))}
            </dl>
          )}
        </section>
      )}
    </div>
  );
}

function PeopleGridCard({
  title,
  count,
  rows,
  isLoading,
  isError,
  emptyText,
  expanded,
  onToggleExpand,
}: {
  title: string;
  count: number;
  rows: FollowUserRow[];
  isLoading: boolean;
  isError: boolean;
  emptyText: string;
  expanded: boolean;
  onToggleExpand: () => void;
}) {
  return (
    <section className="theme-card space-y-3 p-5">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        <span className="text-xs text-muted-foreground">{count}</span>
      </div>
      {isLoading ? (
        <div className="grid grid-cols-3 gap-3" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="aspect-square animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      ) : isError ? (
        <p className="text-sm text-muted-foreground">Couldn&apos;t load list.</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">{emptyText}</p>
      ) : (
        <>
          <ul className="grid grid-cols-3 gap-3">
            {rows.map((row) => {
              const name = [row.user.firstName, row.user.lastName].filter(Boolean).join(" ") || "User";
              return (
                <li key={row.user.id} className="flex flex-col items-center gap-1.5">
                  <Link href={`/feed/creator/${row.user.id}`} className="group block w-full space-y-1 text-center">
                    <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-muted">
                      {row.user.profile?.avatarUrl ? (
                        <Image
                          src={row.user.profile.avatarUrl}
                          alt={name}
                          fill
                          unoptimized
                          sizes="120px"
                          className="object-cover transition-transform group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex size-full items-center justify-center text-muted-foreground">
                          <UserRound className="h-6 w-6" />
                        </div>
                      )}
                    </div>
                    <p className="truncate text-xs font-medium text-foreground group-hover:underline">{name}</p>
                  </Link>
                  {row.isOwner ? (
                    <span className="text-[11px] text-muted-foreground">You</span>
                  ) : (
                    <FollowButton
                      creatorId={row.user.id}
                      initialFollowing={row.isFollowing}
                      className="h-6 px-2.5 text-[11px]"
                    />
                  )}
                </li>
              );
            })}
          </ul>
          {count > 6 && (
            <button
              type="button"
              onClick={onToggleExpand}
              className="text-xs font-semibold text-muted-foreground hover:text-foreground hover:underline"
            >
              {expanded ? "Show less" : `Show all ${count}`}
            </button>
          )}
        </>
      )}
    </section>
  );
}
