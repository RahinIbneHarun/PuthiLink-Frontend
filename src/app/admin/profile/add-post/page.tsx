"use client";

import { AddPostForm } from "@/components/profile/AddPostForm";
import { ProfilePageShell } from "@/components/profile/ProfilePageShell";

export default function AddPostPage() {
  return (
    <ProfilePageShell title="Add post" description="Share something with your followers.">
      <AddPostForm />
    </ProfilePageShell>
  );
}
