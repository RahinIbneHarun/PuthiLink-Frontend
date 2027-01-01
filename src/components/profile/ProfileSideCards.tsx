"use client";

import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, Briefcase, Gauge, Mail } from "lucide-react";
import { AttachmentThumb } from "@/components/profile/PostAttachments";
import { CreatorAvatar } from "@/components/feed/CreatorAvatar";
import { useGetFeedQuery } from "@/features/feed/feedApi";
import type { FeedCreator } from "@/interfaces/feed.interface";
import { attachmentKind } from "@/lib/profile/attachments";
import { useCreatorMap } from "@/lib/feed/use-creators";
import { useMyPosts, useMyProfile } from "@/lib/profile/use-profile";

const cardTitle = "font-serif text-xl font-normal text-foreground";
const mutedText = "text-sm text-muted-foreground";

/** Short facts about the person, like Facebook's "Intro" card. */
export function ProfileIntro() {
  const { profile, isError } = useMyProfile();

  if (isError) return null; // the header already shows the error + retry
  if (!profile) {
    return <section className="theme-card h-44 animate-pulse" aria-busy="true" />;
  }

  const rows = [
    { icon: Briefcase, text: `${profile.field} · ${profile.availability}`, tone: "" },
    { icon: Mail, text: profile.email, tone: "" },
    { icon: BadgeCheck, text: profile.status, tone: "text-emerald-500 dark:text-emerald-400" },
    { icon: Gauge, text: `Profile ${profile.completion}% complete`, tone: "" },
  ];

  return (
    <section className="theme-card space-y-4 p-5">
      <h2 className={cardTitle}>Intro</h2>
      {profile.bio && (
        <p className="text-center text-sm italic text-foreground/85">“{profile.bio}”</p>
      )}
      <ul className="space-y-3 text-sm">
        {rows.map(({ icon: Icon, text, tone }) => (
          <li key={text} className="flex items-center gap-3 text-foreground">
            <Icon className="h-5 w-5 shrink-0 text-muted-foreground" />
            <span className={`min-w-0 break-words ${tone}`}>{text}</span>
          </li>
        ))}
      </ul>
      <Link
        href="/admin/profile/about"
        className="rounded-full border border-border bg-transparent font-medium text-foreground transition-colors hover:bg-muted flex w-full items-center justify-center py-2.5 text-sm font-medium"
      >
        See full About
      </Link>
    </section>
  );
}

/** A grid of the photos you have attached to your posts. */
export function ProfilePhotos() {
  const { posts, isLoading, isError } = useMyPosts();
  const photos = posts
    .flatMap((p) => p.attachments ?? [])
    .filter((a) => attachmentKind(a.type) === "image")
    .slice(0, 9);

  return (
    <section className="theme-card space-y-3 p-5">
      <h2 className={cardTitle}>Photos</h2>
      {isLoading ? (
        <div className="h-24 animate-pulse rounded-xl bg-muted" aria-hidden />
      ) : isError ? (
        <p className={mutedText}>Couldn’t load your photos.</p>
      ) : photos.length === 0 ? (
        <p className={mutedText}>Photos you add to your posts will show up here.</p>
      ) : (
        <div className="grid grid-cols-3 gap-1.5 overflow-hidden rounded-xl">
          {photos.map((a) => (
            <AttachmentThumb key={a.id} attachment={a} />
          ))}
        </div>
      )}
    </section>
  );
}

/** Your friends, shown as a small grid with a link to the full Friends page. */
export function ProfileFriends() {
  const { data: feedPage, isLoading, isError } = useGetFeedQuery({ page: 1 });
  const creatorById = useCreatorMap();
  const seen = new Set<string>();
  const friends: FeedCreator[] = [];
  for (const item of feedPage?.items ?? []) {
    if (!item.author.isFollowing || seen.has(item.author.id)) continue;
    seen.add(item.author.id);
    const mapped = creatorById.get(item.author.id);
    if (mapped) {
      friends.push(mapped);
    } else {
      const name = `${item.author.firstName} ${item.author.lastName}`.trim() || "Unknown";
      friends.push({
        id: item.author.id,
        name,
        handle: name.toLowerCase().replace(/[^a-z0-9]+/g, "") || item.author.id.slice(0, 8),
        avatarUrl: item.author.avatarUrl ?? undefined,
        headline: "",
        verified: false,
        isFollowing: true,
      });
    }
  }
  const loading = isLoading && !feedPage;

  return (
    <section className="theme-card space-y-3 p-5">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className={cardTitle}>Friends</h2>
        <Link href="/feed/friends" className="text-sm font-medium text-muted-foreground hover:text-foreground hover:underline">
          See all
        </Link>
      </div>

      {loading ? (
        <div className="h-24 animate-pulse rounded-xl bg-muted" aria-hidden />
      ) : isError ? (
        <p className={mutedText}>Couldn’t load your friends.</p>
      ) : friends.length === 0 ? (
        <p className={mutedText}>
          No friends yet.{" "}
          <Link href="/feed/friends" className="font-medium text-foreground underline-offset-2 hover:underline">
            Find people to add
          </Link>
          .
        </p>
      ) : (
        <>
          <p className={mutedText}>
            {friends.length} {friends.length === 1 ? "friend" : "friends"}
          </p>
          <ul className="grid grid-cols-3 gap-3">
            {friends.slice(0, 6).map((c) => (
              <li key={c.id}>
                <Link href={`/feed/creator/${c.id}`} className="flex flex-col items-center gap-1.5 text-center">
                  <CreatorAvatar creator={c} size={64} />
                  <span className="w-full truncate text-xs font-medium text-foreground">{c.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/** Small round profile photo used next to the "What's on your mind?" box. */
export function MyAvatar({ size = 40 }: { size?: number }) {
  const { profile } = useMyProfile();

  return (
    <span
      className="relative inline-block shrink-0 overflow-hidden rounded-full bg-muted"
      style={{ width: size, height: size }}
    >
      {profile?.avatarUrl && (
        <Image src={profile.avatarUrl} alt="" fill unoptimized sizes={`${size}px`} className="object-cover" />
      )}
    </span>
  );
}
