import { baseApi } from "@/services/baseApi";
import type { Profile } from "@/interfaces/profile.interface";

/**
 * Placeholder routes — swap these for the real backend routes in one place
 * once the API contract is final. Base URL comes from NEXT_PUBLIC_API_URL.
 */
const ROUTES = {
  user: (id: string) => `/users/${id}`,
  me: "/users/me",
  avatar: "/users/me/avatar",
} as const;

// Defines profile operations: read, edit and avatar upload
export const profileApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getProfile: builder.query<Profile, string>({
      query: (id) => ROUTES.user(id),
      providesTags: (result, error, id) => [{ type: "Profile", id }],
    }),

    updateProfile: builder.mutation<Profile, { id: string; changes: Partial<Profile> }>({
      query: ({ id, changes }) => ({ url: ROUTES.user(id), method: "PATCH", body: changes }),
      invalidatesTags: (result, error, { id }) => [{ type: "Profile", id }],
    }),

    uploadAvatar: builder.mutation<Profile, FormData>({
      query: (formData) => ({ url: ROUTES.avatar, method: "POST", body: formData }),
      invalidatesTags: ["Profile"],
    }),
  }),
});

export const {
  useGetProfileQuery,
  useUpdateProfileMutation,
  useUploadAvatarMutation,
} = profileApi;
