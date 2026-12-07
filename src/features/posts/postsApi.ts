import { baseApi } from "@/services/baseApi";
import type {
  FeedComment,
  FeedPost,
  ReactionType,
  ReportReason,
  SavedFeedPost,
} from "@/interfaces/feed.interface";

/**
 * Placeholder routes — swap these for the real backend routes in one place
 * once the API contract is final. Base URL comes from NEXT_PUBLIC_API_URL.
 */
const ROUTES = {
  posts: "/posts",
  post: (id: string) => `/posts/${id}`,
  saved: "/posts/saved",
  reactions: (id: string) => `/posts/${id}/reactions`,
  save: (id: string) => `/posts/${id}/save`,
  comments: (id: string) => `/posts/${id}/comments`,
  comment: (postId: string, commentId: string) => `/posts/${postId}/comments/${commentId}`,
  report: (id: string) => `/posts/${id}/report`,
  view: (id: string) => `/posts/${id}/view`,
  watch: (id: string) => `/posts/${id}/watch`,
  notify: (id: string) => `/posts/${id}/notify`,
} as const;

export interface NewPostInput {
  title: string;
  body: string;
  category: FeedPost["category"];
  subject: string;
  chapter: string;
  topic: string;
  coverUrl?: string;
}

export interface ReactionResult {
  reactions: FeedPost["reactions"];
  mine: ReactionType | null;
}

/** Bump one post's reaction counts in both the feed list and the detail cache. */
function patchReaction(
  post: FeedPost | undefined,
  previous: ReactionType | null,
  next: ReactionType | null,
) {
  if (!post) return;
  if (previous) post.reactions[previous] = Math.max(0, post.reactions[previous] - 1);
  if (next) post.reactions[next] = post.reactions[next] + 1;
  post.myReaction = next;
}

// Defines the feed's server operations (posts, reactions, saves, comments)
export const postsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPosts: builder.query<FeedPost[], void>({
      query: () => ROUTES.posts,
      providesTags: (result) =>
        result
          ? [...result.map(({ id }) => ({ type: "Post" as const, id })), "Post"]
          : ["Post"],
    }),

    getPost: builder.query<FeedPost, string>({
      query: (id) => ROUTES.post(id),
      providesTags: (result, error, id) => [{ type: "Post", id }],
    }),

    createPost: builder.mutation<FeedPost, NewPostInput>({
      query: (body) => ({ url: ROUTES.posts, method: "POST", body }),
      invalidatesTags: ["Post", "Saved"],
    }),

    updatePost: builder.mutation<FeedPost, { id: string; changes: Partial<FeedPost> }>({
      query: ({ id, changes }) => ({ url: ROUTES.post(id), method: "PATCH", body: changes }),
      invalidatesTags: (result, error, { id }) => [{ type: "Post", id }],
    }),

    deletePost: builder.mutation<{ success: boolean }, string>({
      query: (id) => ({ url: ROUTES.post(id), method: "DELETE" }),
      invalidatesTags: (result, error, id) => [
        { type: "Post", id },
        "Post",
        "Saved",
      ],
    }),

    setReaction: builder.mutation<ReactionResult, { postId: string; reaction: ReactionType }>({
      query: ({ postId, reaction }) => ({
        url: ROUTES.reactions(postId),
        method: "POST",
        body: { reaction },
      }),
      async onQueryStarted({ postId, reaction }, { dispatch, queryFulfilled }) {
        // Optimistic: flip the count immediately, reconcile with the server payload.
        const patches = [
          dispatch(
            postsApi.util.updateQueryData("getPosts", undefined, (draft) => {
              const post = draft.find((p) => p.id === postId);
              patchReaction(post, post?.myReaction ?? null, reaction);
            }),
          ),
          dispatch(
            postsApi.util.updateQueryData("getPost", postId, (draft) => {
              patchReaction(draft, draft.myReaction ?? null, reaction);
            }),
          ),
        ];
        try {
          const { data } = await queryFulfilled;
          // Keep the cache aligned with the server's authoritative counts.
          patches.forEach((p) => p.undo());
          dispatch(
            postsApi.util.updateQueryData("getPosts", undefined, (draft) => {
              const post = draft.find((p) => p.id === postId);
              if (post) {
                post.reactions = data.reactions;
                post.myReaction = data.mine;
              }
            }),
          );
          dispatch(
            postsApi.util.updateQueryData("getPost", postId, (draft) => {
              draft.reactions = data.reactions;
              draft.myReaction = data.mine;
            }),
          );
        } catch {
          patches.forEach((p) => p.undo());
        }
      },
    }),

    toggleSave: builder.mutation<{ postId: string; savedAt: string | null }, { postId: string; saved: boolean }>({
      query: ({ postId, saved }) => ({
        url: ROUTES.save(postId),
        method: saved ? "POST" : "DELETE",
      }),
      async onQueryStarted({ postId, saved }, { dispatch, queryFulfilled }) {
        const savedAt = saved ? new Date().toISOString() : null;
        const patches = [
          dispatch(
            postsApi.util.updateQueryData("getPosts", undefined, (draft) => {
              const post = draft.find((p) => p.id === postId);
              if (post) post.savedAt = savedAt;
            }),
          ),
          dispatch(
            postsApi.util.updateQueryData("getPost", postId, (draft) => {
              draft.savedAt = savedAt;
            }),
          ),
        ];
        try {
          await queryFulfilled;
        } catch {
          patches.forEach((p) => p.undo());
        }
      },
      invalidatesTags: (result, error, { postId }) => [
        "Saved",
        { type: "Post", id: postId },
      ],
    }),

    getSavedPosts: builder.query<SavedFeedPost[], void>({
      query: () => ROUTES.saved,
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: "Post" as const, id })),
              { type: "Saved" as const },
            ]
          : ["Saved"],
    }),

    clearSaved: builder.mutation<{ success: boolean }, void>({
      query: () => ({ url: ROUTES.saved, method: "DELETE" }),
      invalidatesTags: ["Saved"],
    }),

    getPostComments: builder.query<FeedComment[], string>({
      query: (postId) => ROUTES.comments(postId),
      providesTags: (result, error, postId) => [{ type: "Comment", id: postId }],
    }),

    addComment: builder.mutation<FeedComment, { postId: string; text: string }>({
      query: ({ postId, text }) => ({
        url: ROUTES.comments(postId),
        method: "POST",
        body: { text },
      }),
      invalidatesTags: (result, error, { postId }) => [{ type: "Comment", id: postId }],
    }),

    deleteComment: builder.mutation<{ success: boolean }, { postId: string; commentId: string }>({
      query: ({ postId, commentId }) => ({
        url: ROUTES.comment(postId, commentId),
        method: "DELETE",
      }),
      invalidatesTags: (result, error, { postId }) => [{ type: "Comment", id: postId }],
    }),

    reportPost: builder.mutation<
      { success: boolean },
      { postId: string; reason: ReportReason; details: string }
    >({
      query: ({ postId, reason, details }) => ({
        url: ROUTES.report(postId),
        method: "POST",
        body: { reason, details },
      }),
      // A reported post disappears from the viewer's feed.
      invalidatesTags: (result, error, { postId }) => [
        { type: "Post", id: postId },
        "Post",
      ],
    }),

    recordView: builder.mutation<{ success: boolean }, string>({
      // Analytics ping: deliberately tag-free so opening a post never
      // refetches the whole feed just to bump a view counter.
      query: (postId) => ({ url: ROUTES.view(postId), method: "POST" }),
    }),

    addWatchSeconds: builder.mutation<{ success: boolean }, { postId: string; seconds: number }>({
      query: ({ postId, seconds }) => ({
        url: ROUTES.watch(postId),
        method: "POST",
        body: { seconds },
      }),
    }),

    setPostNotify: builder.mutation<{ notify: boolean }, { postId: string; enabled: boolean }>({
      query: ({ postId, enabled }) => ({
        url: ROUTES.notify(postId),
        method: "POST",
        body: { enabled },
      }),
      invalidatesTags: (result, error, { postId }) => [{ type: "Post", id: postId }],
    }),
  }),
});

export const {
  useGetPostsQuery,
  useGetPostQuery,
  useCreatePostMutation,
  useUpdatePostMutation,
  useDeletePostMutation,
  useSetReactionMutation,
  useToggleSaveMutation,
  useGetSavedPostsQuery,
  useClearSavedMutation,
  useGetPostCommentsQuery,
  useAddCommentMutation,
  useDeleteCommentMutation,
  useReportPostMutation,
  useRecordViewMutation,
  useAddWatchSecondsMutation,
  useSetPostNotifyMutation,
} = postsApi;
