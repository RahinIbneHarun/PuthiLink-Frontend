"use client";

import Image from "next/image";
import Link from "next/link";
import { Camera, Loader2, Pencil } from "lucide-react";
import { toast } from "sonner";
import { useGetFriendListsQuery } from "@/features/social/socialApi";
import { useUploadAvatarMutation, useUploadCoverMutation } from "@/features/profile/profileApi";
import { openProfileEditor, setProfileTab, type ProfileTab } from "@/features/profile/profileUiSlice";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { useMyPosts, useMyProfile } from "@/lib/profile/use-profile";
import { cn } from "@/lib/utils";
import { ProfileError } from "./ProfileError";

/** Tabs that switch what the main column shows. */
const TABS: { id: ProfileTab; label: string }[] = [
  { id: "posts", label: "Posts" },
  { id: "learning", label: "Learning" },
];

/** Tabs that open their own page. */
const PAGE_LINKS = [{ href: "/admin/profile/about", label: "About" }];

const tabCls = (active: boolean) =>
  cn(
    "relative shrink-0 whitespace-nowrap rounded-lg px-4 py-3.5 text-sm font-semibold transition-colors",
    active
      ? "text-black after:absolute after:inset-x-3 after:bottom-0 after:h-[3px] after:rounded-full after:bg-black dark:text-white dark:after:bg-white"
      : "text-black/60 hover:bg-black/5 dark:text-white/50 dark:hover:bg-white/10",
  );

/** A label-wrapped hidden file input that uploads the picked image via an RTK Query mutation. */
function ImageUploadButton({
  upload,
  busy,
  label,
  className,
  children,
}: {
  upload: (fd: FormData) => { unwrap: () => Promise<unknown> };
  busy: boolean;
  label: string;
  className: string;
  children: React.ReactNode;
}) {
  const onChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow picking the same file again
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file.");
      return;
    }
    const fd = new FormData();
    fd.append("file", file);
    try {
      await upload(fd).unwrap();
      toast.success(`${label} updated`);
    } catch {
      toast.error(`Couldn't update ${label.toLowerCase()}`);
    }
  };
  return (
    <label aria-label={`Change ${label.toLowerCase()}`} className={cn("cursor-pointer", busy && "pointer-events-none opacity-60", className)}>
      <input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={onChange} />
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
      {children}
    </label>
  );
}

/** Cover photo, big profile photo, name and the tab bar, laid out like a Facebook profile. */
export function ProfileHeader() {
  const dispatch = useAppDispatch();
  const tab = useAppSelector((s) => s.profileUi.activeTab);
  const { profile, isError, isUnauthorized, refetch } = useMyProfile();
  const { posts } = useMyPosts();
  const { data: friendLists } = useGetFriendListsQuery();
  const [uploadAvatar, { isLoading: avatarBusy }] = useUploadAvatarMutation();
  const [uploadCover, { isLoading: coverBusy }] = useUploadCoverMutation();
  const friends = friendLists?.friends.length ?? 0;

  if (isError) return <ProfileError unauthorized={isUnauthorized} onRetry={refetch} />;
  if (!profile) {
    return <section className="theme-card h-72 animate-pulse" aria-busy="true" aria-label="Loading profile" />;
  }

  return (
    <section className="theme-card overflow-hidden shadow-[0_24px_70px_rgba(15,23,42,0.28)] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.03)_inset,0_20px_80px_rgba(0,0,0,0.35)]">
      {/* Cover */}
      <div className="relative h-44 overflow-hidden bg-gradient-to-br from-gray-200 to-gray-300 dark:from-white/5 dark:to-white/10 sm:h-60 lg:h-72">
        {profile.coverUrl && (
          <Image
            src={profile.coverUrl}
            alt="Cover photo"
            fill
            priority
            unoptimized
            sizes="(min-width: 1152px) 1100px, 100vw"
            className="object-cover"
          />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-black/0 to-black/10" />
        <ImageUploadButton
          upload={uploadCover}
          busy={coverBusy}
          label="Cover photo"
          className="absolute bottom-3 right-4 z-10 flex items-center gap-2 rounded-full border border-border bg-white/90 px-3 py-1.5 text-xs font-medium text-black backdrop-blur-sm transition-colors hover:bg-muted dark:bg-black/40 dark:text-white"
        >
          Edit cover photo
        </ImageUploadButton>
      </div>

      {/* Photo, name, stats */}
      <div className="px-5 pb-4 sm:px-8">
        <div className="-mt-16 flex flex-col items-center gap-4 sm:-mt-20 sm:flex-row sm:items-start">
          <div className="relative z-10 size-32 shrink-0 sm:size-40">
            <div className="relative size-full overflow-hidden rounded-full border-4 border-card bg-gray-200 shadow-lg dark:bg-white/10">
              {profile.avatarUrl && (
                <Image src={profile.avatarUrl} alt="Profile photo" fill unoptimized sizes="160px" className="object-cover" />
              )}
            </div>
            <ImageUploadButton
              upload={uploadAvatar}
              busy={avatarBusy}
              label="Profile photo"
              className="absolute bottom-2 right-2 flex size-9 items-center justify-center rounded-full border border-border bg-card text-foreground shadow hover:bg-muted"
            >
              {null}
            </ImageUploadButton>
          </div>

          <div className="relative z-10 min-w-0 flex-1 text-center sm:pt-[5.5rem] sm:text-left">
            <h1 className="text-2xl font-bold tracking-tight text-black dark:text-white sm:text-3xl">{profile.name}</h1>
            <p className="mt-1 text-sm text-black/60 dark:text-white/50">
              {profile.field} · {profile.availability} ·{" "}
              <span className="font-medium text-emerald-500 dark:text-emerald-400">{profile.completion}% complete</span>
            </p>
            <p className="mt-1 min-h-5 text-sm font-medium text-black/80 dark:text-white/70">
              <Link href="/feed/friends" className="hover:underline">
                {friends} {friends === 1 ? "friend" : "friends"}
              </Link>{" "}
              · {posts.length} {posts.length === 1 ? "post" : "posts"}
            </p>
          </div>

          <button
            type="button"
            onClick={() => dispatch(openProfileEditor())}
            className="relative z-10 flex items-center gap-2 self-center rounded-full border border-border bg-transparent px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted sm:mt-24 sm:self-start"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit Profile
          </button>
        </div>
      </div>

      {/* Tab bar */}
      <nav aria-label="Profile sections" className="flex overflow-x-auto border-t border-gray-200 px-2 dark:border-white/10 sm:px-5">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => dispatch(setProfileTab(t.id))}
            className={tabCls(tab === t.id)}
          >
            {t.label}
          </button>
        ))}
        {PAGE_LINKS.map((l) => (
          <Link key={l.href} href={l.href} className={tabCls(false)}>
            {l.label}
          </Link>
        ))}
      </nav>
    </section>
  );
}
