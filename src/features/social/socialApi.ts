import { baseApi } from "@/services/baseApi";
import type { FeedCreator, FeedNotification } from "@/interfaces/feed.interface";

/**
 * Placeholder routes — swap these for the real backend routes in one place
 * once the API contract is final. Base URL comes from NEXT_PUBLIC_API_URL.
 */
const ROUTES = {
  friends: "/friends",
  friend: (id: string) => `/friends/${id}`,
  friendAccept: (id: string) => `/friends/${id}/accept`,
  friendDecline: (id: string) => `/friends/${id}/decline`,
  friendRequest: (id: string) => `/friends/requests/${id}`,
  following: "/users/me/following",
  follow: (id: string) => `/users/${id}/follow`,
  notifications: "/notifications",
  notificationRead: (id: string) => `/notifications/${id}/read`,
  notificationsReadAll: "/notifications/read-all",
  creators: "/creators",
  verification: "/verification",
} as const;

export interface FriendLists {
  friends: string[];
  incoming: string[];
  sent: string[];
}

export type VerificationStatus = "none" | "submitted" | "approved" | "rejected";

export interface VerificationInput {
  name: string;
  role: string;
  institution: string;
  portfolio: string;
  why?: string;
}

// Defines social operations: friends, follows, notifications, creators, verification
export const socialApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getFriendLists: builder.query<FriendLists, void>({
      query: () => ROUTES.friends,
      providesTags: ["Friend"],
    }),

    sendFriendRequest: builder.mutation<FriendLists, string>({
      query: (id) => ({ url: ROUTES.friend(id), method: "POST" }),
      invalidatesTags: ["Friend"],
    }),

    acceptFriendRequest: builder.mutation<FriendLists, string>({
      query: (id) => ({ url: ROUTES.friendAccept(id), method: "POST" }),
      invalidatesTags: ["Friend"],
    }),

    declineFriendRequest: builder.mutation<FriendLists, string>({
      query: (id) => ({ url: ROUTES.friendDecline(id), method: "POST" }),
      invalidatesTags: ["Friend"],
    }),

    cancelFriendRequest: builder.mutation<FriendLists, string>({
      query: (id) => ({ url: ROUTES.friendRequest(id), method: "DELETE" }),
      invalidatesTags: ["Friend"],
    }),

    removeFriend: builder.mutation<FriendLists, string>({
      query: (id) => ({ url: ROUTES.friend(id), method: "DELETE" }),
      invalidatesTags: ["Friend"],
    }),

    getFollowing: builder.query<string[], void>({
      query: () => ROUTES.following,
      providesTags: ["Follow"],
    }),

    /**
     * POST /users/:id/follow follows, DELETE unfollows — the caller passes
     * its current state so the mutation knows which verb to use.
     */
    toggleFollow: builder.mutation<
      { following: string[]; isFollowing: boolean },
      { id: string; following: boolean }
    >({
      query: ({ id, following }) => ({
        url: ROUTES.follow(id),
        method: following ? "DELETE" : "POST",
      }),
      async onQueryStarted({ id }, { dispatch, queryFulfilled }) {
        // Optimistic: flip the Follow button immediately, reconcile on settle.
        const patch = dispatch(
          socialApi.util.updateQueryData("getFollowing", undefined, (draft) => {
            const i = draft.indexOf(id);
            if (i === -1) draft.push(id);
            else draft.splice(i, 1);
          }),
        );
        try {
          await queryFulfilled;
        } catch {
          patch.undo();
        }
      },
      invalidatesTags: ["Follow"],
    }),

    getNotifications: builder.query<FeedNotification[], void>({
      query: () => ROUTES.notifications,
      providesTags: ["Notification"],
    }),

    markNotificationRead: builder.mutation<{ success: boolean }, string>({
      query: (id) => ({ url: ROUTES.notificationRead(id), method: "PATCH" }),
      invalidatesTags: ["Notification"],
    }),

    markAllNotificationsRead: builder.mutation<{ success: boolean }, void>({
      query: () => ({ url: ROUTES.notificationsReadAll, method: "PATCH" }),
      invalidatesTags: ["Notification"],
    }),

    getCreators: builder.query<FeedCreator[], void>({
      query: () => ROUTES.creators,
      providesTags: (result) =>
        result
          ? [...result.map(({ id }) => ({ type: "Creator" as const, id })), "Creator"]
          : ["Creator"],
    }),

    getVerification: builder.query<VerificationStatus, void>({
      query: () => ROUTES.verification,
      providesTags: ["Verification"],
    }),

    submitVerification: builder.mutation<VerificationStatus, VerificationInput>({
      query: (body) => ({ url: ROUTES.verification, method: "POST", body }),
      invalidatesTags: ["Verification"],
    }),
  }),
});

export const {
  useGetFriendListsQuery,
  useSendFriendRequestMutation,
  useAcceptFriendRequestMutation,
  useDeclineFriendRequestMutation,
  useCancelFriendRequestMutation,
  useRemoveFriendMutation,
  useGetFollowingQuery,
  useToggleFollowMutation,
  useGetNotificationsQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
  useGetCreatorsQuery,
  useGetVerificationQuery,
  useSubmitVerificationMutation,
} = socialApi;
