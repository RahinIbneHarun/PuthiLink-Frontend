import { baseApi } from "@/services/baseApi";
import type { Pagination } from "@/features/feed/feedApi";
import type { FeedComment, FeedNotification } from "@/interfaces/feed.interface";

const ROUTES = {
  // Follows & People (Feed API Reference §4)
  follow: (userId: string) => `/follows/${userId}`,
  followStatus: (userId: string) => `/follows/${userId}/status`,
  people: "/follows/people",

  // Comments & Replies (Feed API Reference §3)
  comments: "/comments",
  commentDetail: (commentId: string) => `/comments/${commentId}`,
  commentReplies: (commentId: string) => `/comments/${commentId}/replies`,
  updateComment: (commentId: string) => `/comments/update/${commentId}`,
  deleteComment: (commentId: string) => `/comments/delete/${commentId}`,

  // Notifications (Feed API Reference §9)
  notifications: "/notifications",
  notificationsUnreadCount: "/notifications/unread-count",
  notificationRead: (id: string) => `/notifications/${id}/read`,
  notificationsReadAll: "/notifications/read-all",
  notificationDelete: (id: string) => `/notifications/${id}`,
} as const;

export interface FollowStatus {
  userId: string;
  isFollowing: boolean;
  isOwner: boolean;
}

export interface PersonSummary {
  id: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  bio: string | null;
  isFollowing: boolean;
}

export interface PaginatedList<T> {
  items: T[];
  pagination: Pagination;
  nextPage: number | null;
}

export interface NotificationsQueryArgs {
  page?: number;
  limit?: number;
  filter?: "all" | "unread";
}

interface RawComment {
  id?: string;
  postId?: string;
  post_id?: string;
  parentCommentId?: string | null;
  parent_comment_id?: string | null;
  authorId?: string;
  userId?: string;
  user_id?: string;
  authorName?: string;
  text?: string;
  content?: string;
  createdAt?: string;
  created_at?: string;
  replyCount?: number;
  reply_count?: number;
  _count?: { replies?: number };
  author?: { id?: string; name?: string; firstName?: string; lastName?: string };
}

function mapComment(raw: RawComment): FeedComment {
  const replyCount = raw.replyCount ?? raw.reply_count ?? raw._count?.replies;
  return {
    id: String(raw.id ?? ""),
    postId: raw.postId ?? raw.post_id ?? "",
    parentCommentId: raw.parentCommentId ?? raw.parent_comment_id ?? null,
    authorId: raw.authorId ?? raw.author?.id ?? raw.userId ?? raw.user_id,
    authorName:
      raw.authorName ??
      raw.author?.name ??
      [raw.author?.firstName, raw.author?.lastName].filter(Boolean).join(" "),
    text: raw.text ?? raw.content ?? "",
    createdAt: raw.createdAt ?? raw.created_at ?? "",
    ...(typeof replyCount === "number" ? { replyCount } : {}),
  };
}

function mapPaginated<T>(raw: { data?: T[]; pagination?: Pagination }): PaginatedList<T> {
  const pagination = raw.pagination ?? { page: 1, limit: 10, total: 0, totalPages: 1 };
  return {
    items: raw.data ?? [],
    pagination,
    nextPage: pagination.page < pagination.totalPages ? pagination.page + 1 : null,
  };
}

interface RawNotification {
  id?: string;
  type?: "FOLLOW" | "POST_REACTION" | "POST_COMMENT" | "COMMENT_REPLY" | string;
  kind?: FeedNotification["kind"];
  postId?: string | null;
  actorId?: string;
  actor?: { id?: string; firstName?: string; lastName?: string; avatarUrl?: string | null };
  message?: string;
  isRead?: boolean;
  read?: boolean;
  createdAt?: string;
}

function mapNotification(raw: RawNotification): FeedNotification {
  const type = raw.type ?? "";
  let kind: FeedNotification["kind"] = raw.kind ?? "system";
  let fallbackMsg = "";

  if (type === "FOLLOW") {
    kind = "new-content";
    fallbackMsg = "attached to you";
  } else if (type === "POST_REACTION") {
    kind = "reaction";
    fallbackMsg = "reacted to your post";
  } else if (type === "POST_COMMENT") {
    kind = "reply";
    fallbackMsg = "commented on your post";
  } else if (type === "COMMENT_REPLY") {
    kind = "reply";
    fallbackMsg = "replied to your comment";
  }

  const actorName = raw.actor
    ? [raw.actor.firstName, raw.actor.lastName].filter(Boolean).join(" ") || undefined
    : undefined;

  return {
    id: String(raw.id ?? ""),
    kind,
    actorId: raw.actorId ?? raw.actor?.id,
    actorName,
    postId: raw.postId ?? undefined,
    message: raw.message || fallbackMsg || "sent a notification",
    createdAt: raw.createdAt ?? "",
    read: Boolean(raw.read ?? raw.isRead),
  };
}

// Defines social operations: follows/people, comments/replies, notifications
export const socialApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // ── Follows & People (§4) ────────────────────────
    /** POST /follows/:userId follows, DELETE /follows/:userId unfollows. */
    toggleFollow: builder.mutation<
      { following?: string[]; followingId?: string; isFollowing: boolean },
      { id: string; following: boolean }
    >({
      query: ({ id, following }) => ({
        url: ROUTES.follow(id),
        method: following ? "DELETE" : "POST",
      }),
      async onQueryStarted({ id, following }, { dispatch, queryFulfilled }) {
        const patch = dispatch(
          socialApi.util.updateQueryData("getFollowStatus", id, (draft) => {
            draft.isFollowing = !following;
          }),
        );
        try {
          await queryFulfilled;
        } catch {
          patch.undo();
        }
      },
      invalidatesTags: ["Follow", "Post", "Profile"],
    }),

    /** GET /follows/:userId/status */
    getFollowStatus: builder.query<FollowStatus, string>({
      query: (userId) => ROUTES.followStatus(userId),
      transformResponse: (raw: { data?: FollowStatus } | FollowStatus) =>
        "data" in raw && raw.data ? raw.data : (raw as FollowStatus),
      providesTags: ["Follow"],
    }),

    /** GET /follows/people?page=&limit=&search= */
    getPeople: builder.query<
      PaginatedList<PersonSummary>,
      { page?: number; limit?: number; search?: string } | void
    >({
      query: (args) => ({
        url: ROUTES.people,
        method: "GET",
        params: { page: 1, limit: 10, ...(args ?? {}) },
      }),
      transformResponse: mapPaginated<PersonSummary>,
      providesTags: ["Follow"],
    }),

    // ── Comments & Replies (§3) ──────────────────────
    /** GET /comments?postId=&page=&limit= */
    getPostComments: builder.query<FeedComment[], string>({
      query: (postId) => ({
        url: ROUTES.comments,
        method: "GET",
        params: { postId, page: 1, limit: 50 },
      }),
      transformResponse: (raw: RawComment[] | { data?: RawComment[]; items?: RawComment[] }) => {
        const rows = Array.isArray(raw) ? raw : (raw?.data ?? raw?.items ?? []);
        return rows.filter((r): r is RawComment => Boolean(r?.id)).map(mapComment);
      },
      providesTags: (_result, _error, postId) => [{ type: "Comment", id: postId }],
    }),

    /** GET /comments/:commentId/replies?page=&limit= */
    getCommentReplies: builder.query<
      PaginatedList<FeedComment>,
      { commentId: string; page?: number; limit?: number }
    >({
      query: ({ commentId, page = 1, limit = 10 }) => ({
        url: ROUTES.commentReplies(commentId),
        method: "GET",
        params: { page, limit },
      }),
      transformResponse: (raw: { data?: RawComment[]; pagination?: Pagination }) => {
        const mapped = mapPaginated<RawComment>(raw);
        return { ...mapped, items: mapped.items.map(mapComment) };
      },
      providesTags: (_result, _error, { commentId }) => [{ type: "Comment", id: commentId }],
    }),

    /** POST /comments (root comment or reply when parentCommentId is provided) */
    addComment: builder.mutation<
      FeedComment,
      { postId: string; text: string; parentCommentId?: string }
    >({
      query: ({ postId, text, parentCommentId }) => ({
        url: ROUTES.comments,
        method: "POST",
        body: {
          postId,
          content: text,
          ...(parentCommentId ? { parentCommentId } : {}),
        },
      }),
      transformResponse: (raw: RawComment | { data?: RawComment }) =>
        mapComment("data" in raw && raw.data ? raw.data : (raw as RawComment)),
      invalidatesTags: (_result, _error, { postId, parentCommentId }) => [
        { type: "Comment", id: postId },
        ...(parentCommentId ? [{ type: "Comment" as const, id: parentCommentId }] : []),
        "Post",
      ],
    }),

    /** PATCH /comments/update/:commentId */
    updateComment: builder.mutation<
      FeedComment,
      { postId: string; commentId: string; text: string }
    >({
      query: ({ commentId, text }) => ({
        url: ROUTES.updateComment(commentId),
        method: "PATCH",
        body: { content: text },
      }),
      transformResponse: (raw: RawComment | { data?: RawComment }) =>
        mapComment("data" in raw && raw.data ? raw.data : (raw as RawComment)),
      invalidatesTags: (_result, _error, { postId }) => [{ type: "Comment", id: postId }],
    }),

    /** DELETE /comments/delete/:commentId */
    deleteComment: builder.mutation<
      { message?: string },
      { postId: string; commentId: string; parentCommentId?: string }
    >({
      query: ({ commentId }) => ({
        url: ROUTES.deleteComment(commentId),
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, { postId, parentCommentId }) => [
        { type: "Comment", id: postId },
        ...(parentCommentId ? [{ type: "Comment" as const, id: parentCommentId }] : []),
        "Post",
      ],
    }),

    // ── Notifications (§9) ───────────────────────────
    /** GET /notifications?page=&limit=&filter= */
    getNotifications: builder.query<FeedNotification[], NotificationsQueryArgs | void>({
      query: (args) => ({
        url: ROUTES.notifications,
        method: "GET",
        params: {
          page: args?.page ?? 1,
          limit: args?.limit ?? 20,
          ...(args?.filter ? { filter: args.filter } : {}),
        },
      }),
      transformResponse: (raw: RawNotification[] | { data?: RawNotification[] }) =>
        (Array.isArray(raw) ? raw : (raw?.data ?? [])).map(mapNotification),
      providesTags: ["Notification"],
    }),

    /** GET /notifications/unread-count */
    getUnreadNotificationCount: builder.query<number, void>({
      query: () => ROUTES.notificationsUnreadCount,
      transformResponse: (raw: { data?: { unreadCount?: number }; unreadCount?: number }) =>
        raw?.data?.unreadCount ?? raw?.unreadCount ?? 0,
      providesTags: ["Notification"],
    }),

    /** PATCH /notifications/:id/read */
    markNotificationRead: builder.mutation<{ success?: boolean; message?: string }, string>({
      query: (id) => ({ url: ROUTES.notificationRead(id), method: "PATCH" }),
      invalidatesTags: ["Notification"],
    }),

    /** PATCH /notifications/read-all */
    markAllNotificationsRead: builder.mutation<{ message?: string }, void>({
      query: () => ({ url: ROUTES.notificationsReadAll, method: "PATCH" }),
      invalidatesTags: ["Notification"],
    }),

    /** DELETE /notifications/:id */
    deleteNotification: builder.mutation<{ message?: string }, string>({
      query: (id) => ({ url: ROUTES.notificationDelete(id), method: "DELETE" }),
      invalidatesTags: ["Notification"],
    }),
  }),
});

export const {
  useToggleFollowMutation,
  useGetFollowStatusQuery,
  useGetPeopleQuery,
  useGetPostCommentsQuery,
  useGetCommentRepliesQuery,
  useAddCommentMutation,
  useUpdateCommentMutation,
  useDeleteCommentMutation,
  useGetNotificationsQuery,
  useGetUnreadNotificationCountQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
  useDeleteNotificationMutation,
} = socialApi;
