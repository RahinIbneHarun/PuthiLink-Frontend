import { baseApi } from "@/services/baseApi";
import type { Profile } from "@/interfaces/profile.interface";

/**
 * Routes confirmed against the backend schema (users + profiles tables):
 *   GET /users/:id, PATCH /users/me/profile, POST /users/me/avatar.
 * Base URL comes from NEXT_PUBLIC_API_URL.
 */
const ROUTES = {
  user: (id: string) => `/users/${id}`,
  me: "/users/me",
  profile: "/users/me/profile",
  avatar: "/users/me/avatar",
} as const;

// ── Backend row shape (users JOIN profiles, loose — narrowed by the mapper) ──

interface RawProfile {
  id?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  first_name?: string;
  last_name?: string;
  name?: string;
  role?: string;
  status?: string;
  handle?: string;
  bio?: string | null;
  avatarUrl?: string | null;
  avatar_url?: string | null;
  coverUrl?: string | null;
  cover_url?: string | null;
  field?: string | null;
  availability?: string | null;
  timezone?: string | null;
  homeLocation?: string | null;
  home_location?: string | null;
  currentLocation?: string | null;
  current_location?: string | null;
  birthday?: string | null;
}

/** Fields the profiles table stores that the Profile type can carry — everything else is derived. */
const PROFILE_COLUMNS = ["bio", "avatarUrl", "coverUrl"] as const;

const filled = (value: string | undefined | null) => (value && value.trim() ? 1 : 0);

/** Profile completion: share of schema-backed fields the user has filled in. */
function completionOf(raw: RawProfile): number {
  const tracked = [
    filled(raw.bio),
    filled(raw.avatarUrl ?? raw.avatar_url),
    filled(raw.coverUrl ?? raw.cover_url),
    filled(raw.timezone),
    filled(raw.homeLocation ?? raw.home_location),
    filled(raw.currentLocation ?? raw.current_location),
    filled(raw.birthday),
  ];
  return Math.round((tracked.reduce((a, b) => a + b, 0) / tracked.length) * 100);
}
/** Backend row → the Profile shape the UI renders (field/availability derived). */
function mapProfile(raw: RawProfile): Profile {
  const name =
    raw.name ??
    [raw.firstName ?? raw.first_name, raw.lastName ?? raw.last_name].filter(Boolean).join(" ") ??
    "";
  return {
    id: String(raw.id ?? ""),
    name,
    handle: raw.handle,
    // No columns for these yet — sensible defaults until they land.
    field: raw.field ?? "Student",
    availability: raw.availability ?? "Available",
    completion: completionOf(raw),
    bio: raw.bio ?? "",
    email: raw.email ?? "",
    status: raw.status ?? "Active",
    avatarUrl: raw.avatarUrl ?? raw.avatar_url ?? "",
    coverUrl: raw.coverUrl ?? raw.cover_url ?? "",
  };
}

/**
 * Frontend Profile changes → profiles-table payload.
 * Only schema-backed columns are sent; derived fields (name, completion…)
 * are stripped rather than written to the database.
 */
function toProfilePayload(changes: Partial<Profile>): Record<string, unknown> {
  const payload: Record<string, unknown> = {};
  for (const key of PROFILE_COLUMNS) {
    if (key in changes) payload[key] = changes[key];
  }
  return payload;
}

// Defines profile operations: read, edit and avatar upload
export const profileApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getProfile: builder.query<Profile, string>({
      query: (id) => ROUTES.user(id),
      transformResponse: mapProfile,
      providesTags: (result, error, id) => [{ type: "Profile", id }],
    }),

    updateProfile: builder.mutation<Profile, { id: string; changes: Partial<Profile> }>({
      // Profile edits always target the signed-in user's profile row.
      query: ({ changes }) => ({ url: ROUTES.profile, method: "PATCH", body: toProfilePayload(changes) }),
      transformResponse: mapProfile,
      invalidatesTags: (result, error, { id }) => [{ type: "Profile", id }],
    }),

    uploadAvatar: builder.mutation<Profile, FormData>({
      // Plain multipart upload now; swap to the signed-URL flow when /media lands.
      query: (formData) => ({ url: ROUTES.avatar, method: "POST", body: formData }),
      transformResponse: mapProfile,
      invalidatesTags: ["Profile"],
    }),
  }),
});

export const {
  useGetProfileQuery,
  useUpdateProfileMutation,
  useUploadAvatarMutation,
} = profileApi;
