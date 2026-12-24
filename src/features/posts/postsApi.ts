import { baseApi } from "@/services/baseApi";
import type {
  FeedComment,
  FeedFilters,
  FeedPost,
  PostAttachment,
  PostInsights,
  PostVersion,
  ReactionType,
  ReportReason,
  SavedFeedPost,
} from "@/interfaces/feed.interface";

/**
 * Routes confirmed against the backend API roadmap (module 3 & 4):
 *   POST/GET/PATCH/DELETE /posts, GET /feed?cursor=&limit=,
 *   POST/DELETE /posts/:id/react, POST/GET /posts/:id/comments, DELETE /comments/:id,
 *   DELETE /media/:id.
 * The block below the marker covers features whose database tables don't
 * exist yet (saves, reports, view analytics, per-post notify) — placeholder
 * paths kept so the UI compiles and fails gracefully until they land.
 */
const ROUTES = {
  posts: "/posts",
  feed: "/feed",
  post: (id: string) => `/posts/${id}`,
  userPosts: (userId: string) => `/posts?user=${encodeURIComponent(userId)}`,
  react: (id: string) => `/posts/${id}/react`,
  comments: (id: string) => `/posts/${id}/comments`,
  comment: (commentId: string) => `/comments/${commentId}`,
  media: (id: string) => `/media/${id}`,
  // ── pending backend tables ──────────────────────────────────────────────
  saved: "/posts/saved",
  save: (id: string) => `/posts/${id}/save`,
  report: "/reports",
  view: (id: string) => `/posts/${id}/view`,
  watch: (id: string) => `/posts/${id}/watch`,
  notify: (id: string) => `/posts/${id}/notify`,
} as const;

/** Page size requested from GET /feed (matches the PRD's example `limit=15`). */
export const FEED_PAGE_SIZE = 15;

const REACTION_KINDS: ReactionType[] = ["gold", "diamond", "clap", "sad"];
const EXCERPT_LENGTH = 220;

// ── Backend row shapes (loose — narrowed by the mappers below) ──────────────
// Until the backend ships, these describe the documented database columns
// (snake_case) plus the camelCase style the backend team agreed to use.

interface RawMedia {
  id?: string;
  url?: string;
  fileUrl?: string;
  file_url?: string;
  name?: string;
  fileName?: string;
  file_name?: string;
  type?: string;
  mediaType?: string;
  mimeType?: string;
  size?: number;
}

interface RawPost {
  id?: string;
  userId?: string;
  user_id?: string;
  creatorId?: string;
  title?: string;
  content?: string;
  body?: string;
  excerpt?: string;
  category?: string;
  subject?: string;
  chapter?: string | null;
  topic?: string | null;
  lesson?: string | null;
  thumbnailUrl?: string | null;
  coverUrl?: string | null;
  coverAspect?: string;
  createdAt?: string;
  created_at?: string;
  /** Aggregated counts as a map, or rows like [{ type, count }]. */
  reactions?: unknown;
  myReaction?: unknown;
  savedAt?: string | null;
  notify?: boolean;
  versions?: PostVersion[];
  insights?: PostInsights;
  attachments?: PostAttachment[];
  media?: RawMedia[];
}

interface RawComment {
  id?: string;
  postId?: string;
  post_id?: string;
  authorId?: string;
  userId?: string;
  user_id?: string;
  authorName?: string;
  text?: string;
  content?: string;
  createdAt?: string;
  created_at?: string;
  author?: { name?: string; firstName?: string; lastName?: string };
}

type RawFeedResponse = RawPost[] | { items?: RawPost[]; nextCursor?: string | null };

// ── Mappers (backend row → frontend shape) ──────────────────────────────────

function normalizeReactions(raw: unknown): Record<ReactionType, number> {
  const counts: Record<ReactionType, number> = { gold: 0, diamond: 0, clap: 0, sad: 0 };
  if (Array.isArray(raw)) {
    for (const row of raw as { type?: unknown; count?: unknown }[]) {
      if (typeof row.type === "string" && typeof row.count === "number" && row.type in counts) {
        counts[row.type as ReactionType] = row.count;
      }
    }
  } else if (raw && typeof raw === "object") {
    for (const kind of REACTION_KINDS) {
      const value = (raw as Record<string, unknown>)[kind];
      if (typeof value === "number" && Number.isFinite(value)) counts[kind] = value;
    }
  }
  return counts;
}

function normalizeMine(raw: unknown): ReactionType | null {
  return typeof raw === "string" && REACTION_KINDS.includes(raw as ReactionType)
    ? (raw as ReactionType)
    : null;
}

function mapMedia(raw: RawMedia): PostAttachment {
  const url = raw.url ?? raw.fileUrl ?? raw.file_url;
  return {
    id: String(raw.id ?? url ?? ""),
    name: raw.name ?? raw.fileName ?? raw.file_name ?? "attachment",
    type: raw.type ?? raw.mimeType ?? raw.mediaType ?? "application/octet-stream",
    size: raw.size ?? 0,
    url,
  };
}

function mapPost(raw: RawPost): FeedPost {
  const body = raw.body ?? raw.content ?? "";
  const createdAt = raw.createdAt ?? raw.created_at ?? "";
  const excerpt =
    raw.excerpt ??
    (body.length > EXCERPT_LENGTH ? `${body.slice(0, EXCERPT_LENGTH).trimEnd()}…` : body);

  return {
    id: String(raw.id),
    creatorId: raw.creatorId ?? raw.userId ?? raw.user_id ?? "",
    // No category/subject columns yet — default until the taxonomy is settled.
    category: raw.category === "non-academic" ? "non-academic" : "academic",
    subject: raw.subject ?? raw.topic ?? "General",
    chapter: raw.chapter ?? "",
    topic: raw.topic ?? raw.lesson ?? "General",
    title: raw.title ?? "",
    excerpt,
    body,
    coverUrl: raw.coverUrl ?? raw.thumbnailUrl ?? "",
    coverAspect: raw.coverAspect === "4:3" ? "4:3" : "16:9",
    reactions: normalizeReactions(raw.reactions),
    // No post_versions table yet — every post shows as version 1.
    versions: raw.versions ?? [{ version: 1, editedAt: createdAt, note: "Initial publish" }],
    insights: raw.insights ?? { viewCount: 0, cumulativeSeconds: 0, uniqueViewers: 0 },
    attachments: raw.attachments ?? raw.media?.map(mapMedia),
    createdAt,
    myReaction: normalizeMine(raw.myReaction),
    savedAt: raw.savedAt ?? null,
    notify: raw.notify ?? false,
  };
}

function mapComment(raw: RawComment): FeedComment {
  return {
    id: String(raw.id),
    postId: raw.postId ?? raw.post_id ?? "",
    authorId: raw.authorId ?? raw.userId ?? raw.user_id,
    authorName:
      raw.authorName ??
      raw.author?.name ??
      [raw.author?.firstName, raw.author?.lastName].filter(Boolean).join(" "),
    text: raw.text ?? raw.content ?? "",
    createdAt: raw.createdAt ?? raw.created_at ?? "",
  };
}

const hasId = (raw: RawPost | undefined): raw is RawPost => Boolean(raw?.id);

function mapFeed(raw: RawFeedResponse): { items: FeedPost[]; nextCursor: string | null } {
  const rows = Array.isArray(raw) ? raw : (raw?.items ?? []);
  return {
    items: rows.filter(hasId).map(mapPost),
    nextCursor: Array.isArray(raw) ? null : (raw?.nextCursor ?? null),
  };
}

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

/** Args of one cached getFeed page-group (cursor excluded from the cache key). */
export interface FeedQueryArgs {
  cursor?: string | null;
  filters?: FeedFilters | null;
  limit?: number;
}

export interface FeedPage {
  items: FeedPost[];
  nextCursor: string | null;
}

/** Bump one post's reaction counts in a single post draft. */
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

/**
 * Original args of every cached feed page-group, so optimistic patches can
 * reach the feed no matter which filters it was loaded with.
 */
function feedCacheArgs(getState: () => unknown): FeedQueryArgs[] {
  const root = getState() as Record<string, unknown>;
  const api = root[baseApi.reducerPath] as
    | { queries?: Record<string, { endpointName?: string; originalArgs?: FeedQueryArgs }> }
    | undefined;
  const args: FeedQueryArgs[] = [];
  for (const entry of Object.values(api?.queries ?? {})) {
    if (entry?.endpointName === "getFeed" && entry.originalArgs) args.push(entry.originalArgs);
  }
  return args;
}

// Defines the feed's server operations (posts, reactions, saves, comments)
export const postsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    /**
     * Cursor-paginated personalized feed (PRD: GET /feed?cursor=&limit=).
     * One cache entry per filter set; page requests merge into it so the
     * component can keep appending while optimistic patches still land.
     */
    getFeed: builder.query<FeedPage, FeedQueryArgs>({
      query: ({ cursor, limit = FEED_PAGE_SIZE, filters }) => {
        const qs = new URLSearchParams();
        qs.set("limit", String(limit));
        if (cursor) qs.set("cursor", cursor);
        for (const [key, value] of Object.entries(filters ?? {})) {
          if (value) qs.set(key, String(value));
        }
        return `${ROUTES.feed}?${qs.toString()}`;
      },
      serializeQueryArgs: ({ endpointName, queryArgs }) =>
        JSON.stringify({ endpointName, filters: queryArgs?.filters ?? null }),
      merge: (current, incoming, { arg }) => {
        // Page 1 (no cursor) replaces the list so deleted/reported posts disappear on refetch.
        if (!arg.cursor) {
          current.items = incoming.items;
          current.nextCursor = incoming.nextCursor;
          return;
        }
        const byId = new Map(current.items.map((p) => [p.id, p]));
        for (const item of incoming.items) {
          const existing = byId.get(item.id);
          if (existing) Object.assign(existing, item); // refresh fields on refetch
          else current.items.push(item);
        }
        current.nextCursor = incoming.nextCursor;
      },
      forceRefetch: ({ currentArg, previousArg }) => currentArg?.cursor !== previousArg?.cursor,
      providesTags: (result) =>
        result
          ? [...result.items.map(({ id }) => ({ type: "Post" as const, id })), "Post"]
          : ["Post"],
      transformResponse: mapFeed,
    }),

    getPosts: builder.query<FeedPost[], void>({
      query: () => ROUTES.posts,
      transformResponse: (raw: RawFeedResponse) => mapFeed(raw).items,
      providesTags: (result) =>
        result
          ? [...result.map(({ id }) => ({ type: "Post" as const, id })), "Post"]
          : ["Post"],
    }),

    /** One user's posts (profile page) — avoids downloading every post to filter client-side. */
    getUserPosts: builder.query<FeedPost[], string>({
      query: (userId) => ROUTES.userPosts(userId),
      transformResponse: (raw: RawFeedResponse) =>
        mapFeed(raw).items.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      providesTags: (result) =>
        result
          ? [...result.map(({ id }) => ({ type: "Post" as const, id })), "Post"]
          : ["Post"],
    }),

    getPost: builder.query<FeedPost, string>({
      query: (id) => ROUTES.post(id),
      transformResponse: mapPost,
      providesTags: (result, error, id) => [{ type: "Post", id }],
    }),

    createPost: builder.mutation<FeedPost, NewPostInput>({
      query: (body) => ({ url: ROUTES.posts, method: "POST", body }),
      transformResponse: mapPost,
      invalidatesTags: ["Post", "Saved"],
    }),

    updatePost: builder.mutation<FeedPost, { id: string; changes: Partial<FeedPost> }>({
      query: ({ id, changes }) => ({ url: ROUTES.post(id), method: "PATCH", body: changes }),
      transformResponse: mapPost,
      invalidatesTags: (result, error, { id }) => [{ type: "Post", id }, "Post"],
    }),

    deletePost: builder.mutation<{ success: boolean }, string>({
      query: (id) => ({ url: ROUTES.post(id), method: "DELETE" }),
      async onQueryStarted(id, { dispatch, queryFulfilled, getState }) {
        const patches = feedCacheArgs(getState).map((args) =>
          dispatch(
            postsApi.util.updateQueryData("getFeed", args, (draft) => {
              draft.items = draft.items.filter((p) => p.id !== id);
            }),
          ),
        );
        try {
          await queryFulfilled;
        } catch {
          patches.forEach((p) => p.undo());
        }
      },
      invalidatesTags: (result, error, id) => [
        { type: "Post", id },
        "Post",
        "Saved",
      ],
    }),

    /**
     * POST /posts/:id/react sets or changes the viewer's reaction;
     * a null reaction issues DELETE to remove it (one reaction per user
     * per post — matches the unique constraint in the schema).
     */
    setReaction: builder.mutation<ReactionResult, { postId: string; reaction: ReactionType | null }>({
      query: ({ postId, reaction }) => ({
        url: ROUTES.react(postId),
        method: reaction ? "POST" : "DELETE",
        ...(reaction ? { body: { type: reaction } } : {}),
      }),
      transformResponse: (raw: Partial<ReactionResult> | undefined): ReactionResult => ({
        reactions: normalizeReactions(raw?.reactions),
        mine: normalizeMine(raw?.mine),
      }),
      async onQueryStarted({ postId, reaction }, { dispatch, queryFulfilled, getState }) {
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
          ...feedCacheArgs(getState).map((args) =>
            dispatch(
              postsApi.util.updateQueryData("getFeed", args, (draft) => {
                const post = draft.items.find((p) => p.id === postId);
                patchReaction(post, post?.myReaction ?? null, reaction);
              }),
            ),
          ),
        ];
        try {
          const { data } = await queryFulfilled;
          // Keep the caches aligned with the server's authoritative counts.
          patches.forEach((p) => p.undo());
          const applyServer = (post: FeedPost | undefined) => {
            if (!post) return;
            post.reactions = data.reactions;
            post.myReaction = data.mine;
          };
          dispatch(
            postsApi.util.updateQueryData("getPosts", undefined, (draft) => {
              applyServer(draft.find((p) => p.id === postId));
            }),
          );
          dispatch(
            postsApi.util.updateQueryData("getPost", postId, (draft) => {
              applyServer(draft);
            }),
          );
          for (const args of feedCacheArgs(getState)) {
            dispatch(
              postsApi.util.updateQueryData("getFeed", args, (draft) => {
                applyServer(draft.items.find((p) => p.id === postId));
              }),
            );
          }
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
      async onQueryStarted({ postId, saved }, { dispatch, queryFulfilled, getState }) {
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
          ...feedCacheArgs(getState).map((args) =>
            dispatch(
              postsApi.util.updateQueryData("getFeed", args, (draft) => {
                const post = draft.items.find((p) => p.id === postId);
                if (post) post.savedAt = savedAt;
              }),
            ),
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
      transformResponse: (raw: RawFeedResponse) =>
        mapFeed(raw).items.map((p) => ({ ...p, savedAt: p.savedAt ?? new Date(0).toISOString() })),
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
      transformResponse: (raw: RawComment[] | { items?: RawComment[] }) => {
        const rows = Array.isArray(raw) ? raw : (raw?.items ?? []);
        return rows.filter((r): r is RawComment => Boolean(r?.id)).map(mapComment);
      },
      providesTags: (result, error, postId) => [{ type: "Comment", id: postId }],
    }),

    addComment: builder.mutation<FeedComment, { postId: string; text: string }>({
      query: ({ postId, text }) => ({
        url: ROUTES.comments(postId),
        method: "POST",
        body: { text },
      }),
      transformResponse: mapComment,
      invalidatesTags: (result, error, { postId }) => [{ type: "Comment", id: postId }],
    }),

    updateComment: builder.mutation<FeedComment, { postId: string; commentId: string; text: string }>({
      query: ({ commentId, text }) => ({
        url: ROUTES.comment(commentId),
        method: "PATCH",
        body: { text },
      }),
      transformResponse: mapComment,
      invalidatesTags: (result, error, { postId }) => [{ type: "Comment", id: postId }],
    }),

    deleteComment: builder.mutation<{ success: boolean }, { postId: string; commentId: string }>({
      query: ({ commentId }) => ({
        url: ROUTES.comment(commentId),
        method: "DELETE",
      }),
      invalidatesTags: (result, error, { postId }) => [{ type: "Comment", id: postId }],
    }),

    /** Removes a stored media row (post_media) — e.g. after a post is deleted. */
    deleteMedia: builder.mutation<{ success: boolean }, string>({
      query: (mediaId) => ({ url: ROUTES.media(mediaId), method: "DELETE" }),
    }),

    reportPost: builder.mutation<
      { success: boolean },
      { postId: string; reason: ReportReason; details: string }
    >({
      query: ({ postId, reason, details }) => ({
        url: ROUTES.report,
        method: "POST",
        body: { targetType: "post", targetId: postId, postId, reason, details },
      }),
      async onQueryStarted({ postId }, { dispatch, queryFulfilled, getState }) {
        const patches = feedCacheArgs(getState).map((args) =>
          dispatch(
            postsApi.util.updateQueryData("getFeed", args, (draft) => {
              draft.items = draft.items.filter((p) => p.id !== postId);
            }),
          ),
        );
        try {
          await queryFulfilled;
        } catch {
          patches.forEach((p) => p.undo());
        }
      },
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
  useGetFeedQuery,
  useGetPostsQuery,
  useGetPostQuery,
  useGetUserPostsQuery,
  useCreatePostMutation,
  useUpdatePostMutation,
  useDeletePostMutation,
  useSetReactionMutation,
  useToggleSaveMutation,
  useGetSavedPostsQuery,
  useClearSavedMutation,
  useGetPostCommentsQuery,
  useAddCommentMutation,
  useUpdateCommentMutation,
  useDeleteCommentMutation,
  useDeleteMediaMutation,
  useReportPostMutation,
  useRecordViewMutation,
  useAddWatchSecondsMutation,
  useSetPostNotifyMutation,
} = postsApi;
