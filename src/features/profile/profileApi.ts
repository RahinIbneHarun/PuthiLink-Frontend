import { baseApi } from "@/services/baseApi";
import type {
  Profile,
  ProfileDashboard,
  ProfilePostsQuery,
  ProfilePostsResponse,
  ProfileUpdate,
} from "@/interfaces/profile.interface";

/**
 * Profile routes matching the finalized backend contract:
 *   GET /users/me/profile, PATCH /users/update/profile,
 *   PATCH /users/me/avatar, PATCH /users/me/cover,
 *   GET /users/me/dashboard, GET /users/me/posts, GET /users/:id.
 * Base URL comes from NEXT_PUBLIC_API_URL.
 */
const ROUTES = {
  user: (id: string) => `/users/${id}`,
  meProfile: "/users/me/profile",
  updateProfile: "/users/update/profile",
  avatar: "/users/me/avatar",
  cover: "/users/me/cover",
  dashboard: "/users/me/dashboard",
  myPosts: "/users/me/posts",
  mediaUpload: "/media/upload",
} as const;

/** Cache id used for the signed-in user's own profile entry. */
export const ME = "ME";

// ── Backend row shape (flat or nested `{ data: { ..., profile: {...} } }`) ──

interface RawProfileFields {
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
  createdAt?: string;
  created_at?: string;
  profile?: RawProfileFields | null;
}

type RawProfileResponse = RawProfileFields | { user?: RawProfileFields; data?: RawProfileFields };

const unwrap = (raw: RawProfileResponse): RawProfileFields => {
  let node: RawProfileFields = raw as RawProfileFields;
  if (raw && typeof raw === "object") {
    if ("data" in raw && raw.data) node = raw.data;
    else if ("user" in raw && raw.user) node = raw.user;
  }
  // Flatten nested `{ status, createdAt, profile: { bio, field, ... } }`
  return node?.profile ? { ...node, ...node.profile } : node;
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
    createdAt: raw.createdAt ?? raw.created_at,
  };
  return { ...base, completion: completionOf(base) };
}

/** Only send fields that were actually provided (PATCH semantics). */
function toProfilePayload(changes: ProfileUpdate): Record<string, unknown> {
  return Object.fromEntries(Object.entries(changes).filter(([, v]) => v !== undefined));
}

export type MediaUpdateInput = FormData | { url: string | null };

// Defines profile operations: read, edit, avatar/cover update or removal, dashboard, own posts
export const profileApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    /** GET /users/me/profile — signed-in user's own profile. */
    getMyProfile: builder.query<Profile, void>({
      query: () => ROUTES.meProfile,
      transformResponse: mapProfile,
      providesTags: (result) =>
        result ? [{ type: "Profile", id: ME }, { type: "Profile", id: result.id }] : [{ type: "Profile", id: ME }],
    }),

    /** GET /users/:id — another user's public profile. */
    getProfile: builder.query<Profile, string>({
      query: (id) => ROUTES.user(id),
      transformResponse: mapProfile,
      providesTags: (result, error, id) => [{ type: "Profile", id }],
    }),

    /** PATCH /users/update/profile — update own profile fields. */
    updateProfile: builder.mutation<Profile, ProfileUpdate>({
      query: (changes) => ({ url: ROUTES.updateProfile, method: "PATCH", body: toProfilePayload(changes) }),
      transformResponse: mapProfile,
      async onQueryStarted(changes, { dispatch, queryFulfilled }) {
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

    /**
     * PATCH /users/me/avatar — accepts either:
     * - FormData (uploads via POST /media/upload first, then PATCHes { avatarUrl }), or
     * - { url: string | null } (sets a URL directly or removes with null).
     */
    uploadAvatar: builder.mutation<Profile, MediaUpdateInput>({
      async queryFn(input, _api, _extra, baseQuery) {
        let avatarUrl: string | null;
        if (input instanceof FormData) {
          const up = await baseQuery({ url: ROUTES.mediaUpload, method: "POST", body: input });
          if (up.error) return { error: up.error };
          const media = up.data as { url?: string; fileUrl?: string; file_url?: string } | undefined;
          avatarUrl = media?.url ?? media?.fileUrl ?? media?.file_url ?? "";
        } else {
          avatarUrl = input.url;
        }
        const saved = await baseQuery({ url: ROUTES.avatar, method: "PATCH", body: { avatarUrl } });
        if (saved.error) return { error: saved.error };
        return { data: mapProfile(saved.data as RawProfileResponse) };
      },
      invalidatesTags: ["Profile", "Creator"],
    }),

    /**
     * PATCH /users/me/cover — accepts either:
     * - FormData (uploads via POST /media/upload first, then PATCHes { coverUrl }), or
     * - { url: string | null } (sets a URL directly or removes with null).
     */
    uploadCover: builder.mutation<Profile, MediaUpdateInput>({
      async queryFn(input, _api, _extra, baseQuery) {
        let coverUrl: string | null;
        if (input instanceof FormData) {
          const up = await baseQuery({ url: ROUTES.mediaUpload, method: "POST", body: input });
          if (up.error) return { error: up.error };
          const media = up.data as { url?: string; fileUrl?: string; file_url?: string } | undefined;
          coverUrl = media?.url ?? media?.fileUrl ?? media?.file_url ?? "";
        } else {
          coverUrl = input.url;
        }
        const saved = await baseQuery({ url: ROUTES.cover, method: "PATCH", body: { coverUrl } });
        if (saved.error) return { error: saved.error };
        return { data: mapProfile(saved.data as RawProfileResponse) };
      },
      invalidatesTags: ["Profile"],
    }),

    /** GET /users/me/dashboard — statistics and weekly activity. */
    getMyDashboard: builder.query<ProfileDashboard, void>({
      query: () => ROUTES.dashboard,
      transformResponse: (raw: ProfileDashboard | { data?: ProfileDashboard }): ProfileDashboard =>
        "data" in raw && raw.data
          ? raw.data
          : (raw as ProfileDashboard),
      providesTags: [{ type: "Profile", id: ME }],
    }),

    /** GET /users/me/posts?page=&limit=&topic= — own posts with pagination & topic filter. */
    getMyPosts: builder.query<ProfilePostsResponse, ProfilePostsQuery | void>({
      query: (args) => {
        const qs = new URLSearchParams();
        if (args?.page) qs.set("page", String(args.page));
        if (args?.limit) qs.set("limit", String(args.limit));
        if (args?.topic) qs.set("topic", args.topic);
        const query = qs.toString();
        return query ? `${ROUTES.myPosts}?${query}` : ROUTES.myPosts;
      },
      providesTags: ["Post"],
    }),
  }),
});

export const {
  useGetMyProfileQuery,
  useGetProfileQuery,
  useUpdateProfileMutation,
  useUploadAvatarMutation,
  useUploadCoverMutation,
  useGetMyDashboardQuery,
  useGetMyPostsQuery,
} = profileApi;
