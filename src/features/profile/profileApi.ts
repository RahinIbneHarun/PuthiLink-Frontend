import { baseApi } from "@/services/baseApi";
import type { Profile, ProfileUpdate } from "@/interfaces/profile.interface";

/**
 * Routes confirmed against the backend schema (users + profiles tables):
 *   GET /users/me, GET /users/:id, PATCH /users/me/profile,
 *   POST /users/me/avatar, POST /users/me/cover.
 * Base URL comes from NEXT_PUBLIC_API_URL.
 */
const ROUTES = {
  user: (id: string) => `/users/${id}`,
  me: "/users/me",
  profile: "/users/me/profile",
  mediaUpload: "/media/upload",
} as const;

/** Cache id used for the signed-in user's own profile entry. */
export const ME = "ME";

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

/** Some backends wrap the row: `{ user: {...} }` / `{ data: {...} }`. */
type RawProfileResponse = RawProfile | { user?: RawProfile; data?: RawProfile };

const unwrap = (raw: RawProfileResponse): RawProfile => {
  if (raw && typeof raw === "object") {
    if ("user" in raw && raw.user) return raw.user;
    if ("data" in raw && raw.data) return raw.data;
  }
  return raw as RawProfile;
};

const filled = (value: string | undefined | null) => (value && value.trim() ? 1 : 0);

/** Profile completion: share of schema-backed fields the user has filled in. */
function completionOf(p: Omit<Profile, "completion">): number {
  const tracked = [
    filled(p.bio),
    filled(p.avatarUrl),
    filled(p.coverUrl),
    filled(p.timezone),
    filled(p.homeLocation),
    filled(p.currentLocation),
    filled(p.birthday),
  ];
  return Math.round((tracked.reduce((a, b) => a + b, 0) / tracked.length) * 100);
}

/** Backend row → the Profile shape the UI renders (field/availability derived). */
export function mapProfile(response: RawProfileResponse): Profile {
  const raw = unwrap(response);
  const firstName = raw.firstName ?? raw.first_name ?? "";
  const lastName = raw.lastName ?? raw.last_name ?? "";
  const base = {
    id: String(raw.id ?? ""),
    name: raw.name || [firstName, lastName].filter(Boolean).join(" ") || raw.email || "",
    firstName,
    lastName,
    handle: raw.handle,
    // No columns for these yet — sensible defaults until they land.
    field: raw.field ?? "Student",
    availability: raw.availability ?? "Available",
    bio: raw.bio ?? "",
    email: raw.email ?? "",
    status: raw.status ?? "Active",
    avatarUrl: raw.avatarUrl ?? raw.avatar_url ?? "",
    coverUrl: raw.coverUrl ?? raw.cover_url ?? "",
    timezone: raw.timezone ?? "",
    homeLocation: raw.homeLocation ?? raw.home_location ?? "",
    currentLocation: raw.currentLocation ?? raw.current_location ?? "",
    birthday: (raw.birthday ?? "").slice(0, 10),
  };
  return { ...base, completion: completionOf(base) };
}

/** Only send fields that were actually provided (PATCH semantics). */
function toProfilePayload(changes: ProfileUpdate): Record<string, unknown> {
  return Object.fromEntries(Object.entries(changes).filter(([, v]) => v !== undefined));
}

// Defines profile operations: read (me / any user), edit, avatar and cover upload
export const profileApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    /** The signed-in user's profile. Doesn't depend on /auth/me resolving first. */
    getMyProfile: builder.query<Profile, void>({
      query: () => ROUTES.me,
      transformResponse: mapProfile,
      providesTags: (result) =>
        result ? [{ type: "Profile", id: ME }, { type: "Profile", id: result.id }] : [{ type: "Profile", id: ME }],
    }),

    getProfile: builder.query<Profile, string>({
      query: (id) => ROUTES.user(id),
      transformResponse: mapProfile,
      providesTags: (result, error, id) => [{ type: "Profile", id }],
    }),

    updateProfile: builder.mutation<Profile, ProfileUpdate>({
      // Profile edits always target the signed-in user's profile row.
      query: (changes) => ({ url: ROUTES.profile, method: "PATCH", body: toProfilePayload(changes) }),
      transformResponse: mapProfile,
      async onQueryStarted(changes, { dispatch, queryFulfilled }) {
        // Optimistic: show the edit immediately, roll back if the server rejects it.
        const patch = dispatch(
          profileApi.util.updateQueryData("getMyProfile", undefined, (draft) => {
            Object.assign(draft, toProfilePayload(changes));
            draft.name = [draft.firstName, draft.lastName].filter(Boolean).join(" ") || draft.name;
            draft.completion = completionOf(draft);
          }),
        );
        try {
          await queryFulfilled;
        } catch {
          patch.undo();
        }
      },
      invalidatesTags: ["Profile"],
    }),

    uploadAvatar: builder.mutation<Profile, FormData>({
      // 2-step roadmap flow: POST /media/upload → PATCH /users/me/profile { avatarUrl }
      async queryFn(formData, _api, _extra, baseQuery) {
        const up = await baseQuery({ url: ROUTES.mediaUpload, method: "POST", body: formData });
        if (up.error) return { error: up.error };
        const media = up.data as { url?: string; fileUrl?: string; file_url?: string } | undefined;
        const avatarUrl = media?.url ?? media?.fileUrl ?? media?.file_url ?? "";
        const saved = await baseQuery({ url: ROUTES.profile, method: "PATCH", body: { avatarUrl } });
        if (saved.error) return { error: saved.error };
        return { data: mapProfile(saved.data as RawProfileResponse) };
      },
      invalidatesTags: ["Profile", "Creator"],
    }),

    uploadCover: builder.mutation<Profile, FormData>({
      // 2-step roadmap flow: POST /media/upload → PATCH /users/me/profile { coverUrl }
      async queryFn(formData, _api, _extra, baseQuery) {
        const up = await baseQuery({ url: ROUTES.mediaUpload, method: "POST", body: formData });
        if (up.error) return { error: up.error };
        const media = up.data as { url?: string; fileUrl?: string; file_url?: string } | undefined;
        const coverUrl = media?.url ?? media?.fileUrl ?? media?.file_url ?? "";
        const saved = await baseQuery({ url: ROUTES.profile, method: "PATCH", body: { coverUrl } });
        if (saved.error) return { error: saved.error };
        return { data: mapProfile(saved.data as RawProfileResponse) };
      },
      invalidatesTags: ["Profile"],
    }),
  }),
});

export const {
  useGetMyProfileQuery,
  useGetProfileQuery,
  useUpdateProfileMutation,
  useUploadAvatarMutation,
  useUploadCoverMutation,
} = profileApi;
