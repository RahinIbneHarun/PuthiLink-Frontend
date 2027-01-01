import { baseApi } from "@/services/baseApi";
import type { FeedReaction, Pagination } from "@/features/feed/feedApi";

const ROUTES = {
  posts: "/posts",
  savedPosts: "/posts/saved",
  post: (id: string) => `/posts/${id}`,
  savePost: (id: string) => `/posts/${id}/save`,
  updatePost: (id: string) => `/posts/update/${id}`,
  react: (id: string) => `/reactions/post/${id}`,

  media: "/post-media",
  postMedia: (id: string) => `/post-media/post/${id}`,
  mediaDetail: (id: string) => `/post-media/${id}`,
  mediaFile: (id: string) => `/post-media/${id}/file`,
  updateMedia: (id: string) => `/post-media/update/${id}`,
  deleteMedia: (id: string) => `/post-media/delete/${id}`,
} as const;

// ── Backend response types ───────────────────────────

export interface PostMedia {
  id: string;
  postId: string;
  mediaType: string;
  fileUrl: string;
  blobName: string | null;
  fileName: string;
  sortOrder: number;
  createdAt: string;
}

export interface Post {
  id: string;
  userId: string;
  title: string;
  content: string;
  postType: string;
  topic: string;
  chapter: string | null;
  lesson: string | null;
  visibility: string;
  thumbnailUrl: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  media?: PostMedia[];
}

export interface ReactionResult {
  postId: string;
  reactionCount: number;
  reactionCounts: Record<FeedReaction, number>;
  myReaction: FeedReaction | null;
}

export interface SavedPostRow {
  postId: string;
  savedAt: string;
}

type RawSavedRow = {
  postId?: string;
  post_id?: string;
  id?: string;
  savedAt?: string;
  saved_at?: string;
};

function mapSavedPosts(raw: unknown): SavedPostRow[] {
  const arr: RawSavedRow[] = Array.isArray(raw)
    ? (raw as RawSavedRow[])
    : raw && typeof raw === "object" && "data" in raw && Array.isArray((raw as { data: unknown }).data)
      ? ((raw as { data: RawSavedRow[] }).data)
      : [];

  return arr
    .map((entry): SavedPostRow | null => {
      const postId = entry.postId ?? entry.post_id ?? entry.id;
      if (!postId) return null;
      return {
        postId: String(postId),
        savedAt: entry.savedAt ?? entry.saved_at ?? new Date().toISOString(),
      };
    })
    .filter((item): item is SavedPostRow => item !== null);
}

interface MessageResponse {
  message: string;
}

interface ApiResponse<T> extends MessageResponse {
  data: T;
}

interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: Pagination;
}

export interface PageResult<T> {
  items: T[];
  pagination: Pagination;
  nextPage: number | null;
}

export interface PageArgs {
  page?: number;
  limit?: number;
}

// ── Request types ────────────────────────────────────

export interface NewPostInput {
  title: string;
  content: string;
  postType: string;
  topic: string;
  chapter?: string;
  lesson?: string;
  visibility?: string;
  files?: File[];
}

export type UpdatePostInput = Partial<Omit<NewPostInput, "files">>;

function mapPage<T>(raw: PaginatedResponse<T>): PageResult<T> {
  const { page, totalPages } = raw.pagination;
  return {
    items: raw.data,
    pagination: raw.pagination,
    nextPage: page < totalPages ? page + 1 : null,
  };
}

// Use JSON for text posts and FormData when images are attached.
function createPostBody({ files, ...fields }: NewPostInput) {
  if (!files?.length) return fields;

  const formData = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined) formData.append(key, value);
  }
  files.forEach((file) => formData.append("files", file));
  return formData;
}

// An image URL, not a Redux-cached Blob.
export function getMediaFileUrl(mediaId: string): string {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!baseUrl) throw new Error("NEXT_PUBLIC_API_URL is not configured");
  return baseUrl.replace(/\/$/, "") + ROUTES.mediaFile(mediaId);
}

// ── Posts API endpoints ──────────────────────────────

export const postsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPosts: builder.query<PageResult<Post>, PageArgs | void>({
      query: (args) => ({
        url: ROUTES.posts,
        method: "GET",
        params: { page: 1, limit: 10, ...(args ?? {}) },
      }),
      transformResponse: (raw: PaginatedResponse<Post>) => mapPage(raw),
      providesTags: (result) => [
        "Post",
        ...(result?.items.map(({ id }) => ({ type: "Post" as const, id })) ?? []),
      ],
    }),

    getPost: builder.query<Post, string>({
      query: (id) => ({
        url: ROUTES.post(id),
        method: "GET",
      }),
      transformResponse: (raw: ApiResponse<Post>) => raw.data,
      providesTags: (_result, _error, id) => [{ type: "Post", id }],
    }),

    createPost: builder.mutation<Post, NewPostInput>({
      query: (input) => ({
        url: ROUTES.posts,
        method: "POST",
        body: createPostBody(input),
      }),
      transformResponse: (raw: ApiResponse<Post>) => raw.data,
      invalidatesTags: ["Post"],
    }),

    updatePost: builder.mutation<Post, { id: string; changes: UpdatePostInput }>({
      query: ({ id, changes }) => ({
        url: ROUTES.updatePost(id),
        method: "PATCH",
        body: changes,
      }),
      transformResponse: (raw: ApiResponse<Post>) => raw.data,
      invalidatesTags: ["Post"],
    }),

    deletePost: builder.mutation<MessageResponse, string>({
      query: (id) => ({
        url: ROUTES.post(id),
        method: "DELETE",
      }),
      invalidatesTags: ["Post"],
    }),

    // PUT sets or changes a reaction; DELETE removes it.
    setReaction: builder.mutation<
      ReactionResult,
      { postId: string; reaction: FeedReaction | null }
    >({
      query: ({ postId, reaction }) => ({
        url: ROUTES.react(postId),
        method: reaction === null ? "DELETE" : "PUT",
        ...(reaction === null ? {} : { body: { type: reaction } }),
      }),
      transformResponse: (raw: ApiResponse<ReactionResult>) => raw.data,
      invalidatesTags: ["Post"],
    }),

    getPostMedia: builder.query<PostMedia[], string>({
      query: (postId) => ({
        url: ROUTES.postMedia(postId),
        method: "GET",
      }),
      transformResponse: (raw: ApiResponse<PostMedia[]>) => raw.data,
      providesTags: ["Post"],
    }),

    getMedia: builder.query<PostMedia, string>({
      query: (mediaId) => ({
        url: ROUTES.mediaDetail(mediaId),
        method: "GET",
      }),
      transformResponse: (raw: ApiResponse<PostMedia>) => raw.data,
      providesTags: ["Post"],
    }),

    getAllMedia: builder.query<PageResult<PostMedia>, PageArgs | void>({
      query: (args) => ({
        url: ROUTES.media,
        method: "GET",
        params: { page: 1, limit: 10, ...(args ?? {}) },
      }),
      transformResponse: (raw: PaginatedResponse<PostMedia>) => mapPage(raw),
      providesTags: ["Post"],
    }),

    updateMedia: builder.mutation<PostMedia, { mediaId: string; sortOrder: number }>({
      query: ({ mediaId, sortOrder }) => ({
        url: ROUTES.updateMedia(mediaId),
        method: "PATCH",
        body: { sortOrder },
      }),
      transformResponse: (raw: ApiResponse<PostMedia>) => raw.data,
      invalidatesTags: ["Post"],
    }),

    deleteMedia: builder.mutation<MessageResponse, string>({
      query: (mediaId) => ({
        url: ROUTES.deleteMedia(mediaId),
        method: "DELETE",
      }),
      invalidatesTags: ["Post"],
    }),

    /** GET /posts/saved — current user's saved posts. */
    getSavedPosts: builder.query<SavedPostRow[], void>({
      query: () => ({
        url: ROUTES.savedPosts,
        method: "GET",
      }),
      transformResponse: mapSavedPosts,
      providesTags: ["Saved"],
    }),

    /** POST /posts/:id/save — save a post. */
    savePost: builder.mutation<MessageResponse, string>({
      query: (postId) => ({
        url: ROUTES.savePost(postId),
        method: "POST",
      }),
      invalidatesTags: ["Saved", "Post"],
    }),

    /** DELETE /posts/:id/save — remove a saved post. */
    unsavePost: builder.mutation<MessageResponse, string>({
      query: (postId) => ({
        url: ROUTES.savePost(postId),
        method: "DELETE",
      }),
      invalidatesTags: ["Saved", "Post"],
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
  useGetPostMediaQuery,
  useGetMediaQuery,
  useGetAllMediaQuery,
  useUpdateMediaMutation,
  useDeleteMediaMutation,
  useGetSavedPostsQuery,
  useSavePostMutation,
  useUnsavePostMutation,
} = postsApi;
