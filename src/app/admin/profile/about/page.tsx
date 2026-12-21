"use client";

import { ProfileAbout } from "@/components/profile/ProfileAbout";
import { ProfilePageShell } from "@/components/profile/ProfilePageShell";

export default function ProfileAboutPage() {
  return (
    <ProfilePageShell title="About" description="Everything on your profile.">
      <ProfileAbout />
    </ProfilePageShell>
  );
}
