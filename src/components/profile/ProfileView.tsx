"use client";

import { GraduationCap } from "lucide-react";
import { useAppSelector } from "@/hooks/redux";
import { EditProfileDialog } from "./EditProfileDialog";
import { ProfileComposer } from "./ProfileComposer";
import { ProfileHeader } from "./ProfileHeader";
import { ProfilePosts } from "./ProfilePosts";
import { ProfileFriends, ProfileIntro, ProfilePhotos } from "./ProfileSideCards";

/** The /admin/profile page: header + tabbed main column + side cards. Tab lives in `profileUi`. */
export function ProfileView() {
  const tab = useAppSelector((s) => s.profileUi.activeTab);

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6">
      <ProfileHeader />

      {tab === "posts" ? (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <aside className="space-y-5">
            <ProfileIntro />
            <ProfilePhotos />
            <ProfileFriends />
          </aside>
          <div className="min-w-0 space-y-5">
            <ProfileComposer />
            <ProfilePosts />
          </div>
        </div>
      ) : (
        <section className="theme-card flex flex-col items-center gap-2 px-6 py-12 text-center">
          <GraduationCap className="h-8 w-8 text-black/40 dark:text-white/40" />
          <h2 className="font-semibold text-black dark:text-white">Learning</h2>
          <p className="text-sm text-black/60 dark:text-white/50">Your learning progress will show up here.</p>
        </section>
      )}

      <EditProfileDialog />
    </div>
  );
}
