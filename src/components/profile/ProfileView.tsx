"use client";

import { useState } from "react";
import { GraduationCap } from "lucide-react";
import { EditProfileDialog } from "./EditProfileDialog";
import { ProfileComposer } from "./ProfileComposer";
import { ProfileDashboard } from "./ProfileDashboard";
import { ProfileHeader, type ProfileTab } from "./ProfileHeader";
import { ProfilePosts } from "./ProfilePosts";
import { ProfileFriends, ProfileIntro, ProfilePhotos } from "./ProfileSideCards";

/** The /admin/profile page: header + tabbed main column + side cards. UI state is local (useState). */
export function ProfileView() {
  const [tab, setTab] = useState<ProfileTab>("posts");
  const [editOpen, setEditOpen] = useState(false);

  return (
    <div className="w-full space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      <ProfileHeader tab={tab} onTab={setTab} onEdit={() => setEditOpen(true)} />

      {tab === "posts" ? (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <aside className="space-y-5">
            <ProfileIntro />
            <ProfileDashboard />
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
          <GraduationCap className="h-8 w-8 text-muted-foreground" />
          <h2 className="font-semibold text-foreground">Learning</h2>
          <p className="text-sm text-muted-foreground">Your learning progress will show up here.</p>
        </section>
      )}

      <EditProfileDialog open={editOpen} onClose={() => setEditOpen(false)} />
    </div>
  );
}
