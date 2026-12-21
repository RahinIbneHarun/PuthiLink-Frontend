"use client";

import { Pencil } from "lucide-react";
import { openProfileEditor } from "@/features/profile/profileUiSlice";
import { useAppDispatch } from "@/hooks/redux";
import { useMyProfile } from "@/lib/profile/use-profile";
import { EditProfileDialog } from "./EditProfileDialog";
import { ProfileError } from "./ProfileError";

/** Full "About" page: every profile field, with an edit shortcut. */
export function ProfileAbout() {
  const dispatch = useAppDispatch();
  const { profile, isError, isUnauthorized, refetch } = useMyProfile();

  if (isError) return <ProfileError unauthorized={isUnauthorized} onRetry={refetch} />;
  if (!profile) return <section className="theme-card h-64 animate-pulse" aria-busy="true" />;

  const rows: [string, string][] = [
    ["Name", profile.name],
    ["Email", profile.email],
    ["Bio", profile.bio],
    ["Field", profile.field],
    ["Availability", profile.availability],
    ["Current location", profile.currentLocation],
    ["Hometown", profile.homeLocation],
    ["Timezone", profile.timezone],
    ["Birthday", profile.birthday],
    ["Status", profile.status],
    ["Profile completion", `${profile.completion}%`],
  ];

  return (
    <>
      <section className="theme-card divide-y divide-gray-200 dark:divide-white/10">
        {rows.map(([label, value]) => (
          <div key={label} className="flex gap-4 px-5 py-3 text-sm">
            <span className="w-40 shrink-0 text-black/60 dark:text-white/50">{label}</span>
            <span className="min-w-0 break-words text-black dark:text-white">
              {value || <span className="text-black/40 dark:text-white/30">Not set</span>}
            </span>
          </div>
        ))}
      </section>
      <button
        type="button"
        onClick={() => dispatch(openProfileEditor())}
        className="inline-flex h-9 items-center gap-2 rounded-full border border-border px-4 text-sm font-medium hover:bg-muted"
      >
        <Pencil className="h-3.5 w-3.5" /> Edit details
      </button>
      <EditProfileDialog />
    </>
  );
}
