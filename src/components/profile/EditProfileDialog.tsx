"use client";

import { useEffect, useState } from "react";
import { Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { useUpdateProfileMutation } from "@/features/profile/profileApi";
import { closeProfileEditor } from "@/features/profile/profileUiSlice";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import type { Profile, ProfileUpdate } from "@/interfaces/profile.interface";
import { useMyProfile } from "@/lib/profile/use-profile";

const FIELDS: { key: keyof ProfileUpdate; label: string; type?: string; multiline?: boolean }[] = [
  { key: "firstName", label: "First name" },
  { key: "lastName", label: "Last name" },
  { key: "bio", label: "Bio", multiline: true },
  { key: "currentLocation", label: "Current location" },
  { key: "homeLocation", label: "Hometown" },
  { key: "timezone", label: "Timezone" },
  { key: "birthday", label: "Birthday", type: "date" },
];

const inputCls =
  "w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

const formFrom = (p: Profile): Required<ProfileUpdate> => ({
  firstName: p.firstName,
  lastName: p.lastName,
  bio: p.bio,
  currentLocation: p.currentLocation,
  homeLocation: p.homeLocation,
  timezone: p.timezone,
  birthday: p.birthday,
});

/** Edit Profile modal. Open/closed state lives in `profileUi`; saving goes through RTK Query. */
export function EditProfileDialog() {
  const open = useAppSelector((s) => s.profileUi.editOpen);
  const { profile } = useMyProfile();
  if (!open || !profile) return null;
  // Keyed by profile id so the form re-seeds from fresh server data each time.
  return <EditProfileForm key={profile.id} profile={profile} />;
}

function EditProfileForm({ profile }: { profile: Profile }) {
  const dispatch = useAppDispatch();
  const [updateProfile, { isLoading }] = useUpdateProfileMutation();
  const [form, setForm] = useState(() => formFrom(profile));
  const close = () => dispatch(closeProfileEditor());

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && dispatch(closeProfileEditor());
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dispatch]);

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // Send only the fields that changed.
    const original = formFrom(profile);
    const changes: ProfileUpdate = {};
    for (const { key } of FIELDS) {
      const value = form[key].trim();
      if (value !== original[key]) changes[key] = value;
    }
    if (Object.keys(changes).length === 0) {
      close();
      return;
    }
    try {
      await updateProfile(changes).unwrap();
      toast.success("Profile updated");
      close();
    } catch {
      toast.error("Couldn't save your profile. Please try again.");
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-profile-title"
      onClick={close}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4"
    >
      <form
        onSubmit={onSubmit}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-xl"
      >
        <div className="flex items-center justify-between">
          <h2 id="edit-profile-title" className="text-lg font-semibold">Edit profile</h2>
          <button type="button" onClick={close} aria-label="Close" className="rounded-full p-1.5 hover:bg-muted">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {FIELDS.map(({ key, label, type, multiline }) => (
            <label key={key} className={`space-y-1 text-sm font-medium ${multiline ? "sm:col-span-2" : ""}`}>
              <span>{label}</span>
              {multiline ? (
                <textarea
                  rows={3}
                  value={form[key]}
                  onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                  className={inputCls}
                />
              ) : (
                <input
                  type={type ?? "text"}
                  value={form[key]}
                  onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                  className={inputCls}
                />
              )}
            </label>
          ))}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={close} className="h-9 rounded-full border border-border px-4 text-sm font-medium hover:bg-muted">
            Cancel
          </button>
          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex h-9 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
            Save
          </button>
        </div>
      </form>
    </div>
  );
}
