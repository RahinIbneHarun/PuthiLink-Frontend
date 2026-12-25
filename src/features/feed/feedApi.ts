import { baseApi } from "@/services/baseApi";

const ROUTES = {
  feed: "/feed",
  topCreators: "/feed/top-creators",
  recentFollowing: "/feed/following/recent",
} as const;

export const FEED_PAGE_SIZE = 15;

// ── Backend response types ────────────────────────────

export type FeedReaction =
  | "like"
  | "love"
  | "haha"
  | "wow"
  | "sad"
  | "angry";

export interface FeedAuthor {
  id: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  isFollowing: boolean;
}

export interface FeedMedia {
  id: string;
  fileUrl: string;
  mediaType?: string;
  sortOrder?: number;
}

interface BaseFeedItem {
  id: string;
  title: string;
  content: string;
  topic: string;
  chapter: string | null;
  lesson: string | null;
  author: FeedAuthor;
  isOwner: boolean;
  createdAt: string;
}

// Regular post
export interface FeedPostItem extends BaseFeedItem {
  type: "POST";
  postType: string;
  thumbnailUrl: string | null;
  status: null;
  commentCount: number;
  myReaction: FeedReaction | null;
  reactionCount: number;
  reactionCounts: Record<FeedReaction, number>;
  media: FeedMedia[];
}

// Learning request
export interface FeedRequestItem extends BaseFeedItem {
  type: "LEARNING_REQUEST";
  status: string;
}

// Feed supports both posts and learning requests
export type FeedItem = FeedPostItem | FeedRequestItem;

// ── Query parameters ─────────────────────────────────

export interface FeedFilters {
  type?: "post" | "request";
  source?: "following";
  topic?: string;
  search?: string;
}

export interface FeedQueryArgs {
  page?: number;
  limit?: number;
  filters?: FeedFilters | null;
}

// ── Pagination and response structures ───────────────

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface ListResponse<T> {
  message: string;
  data: T[];
}

interface RawFeedResponse extends ListResponse<FeedItem> {
  pagination: Pagination;
}

export interface FeedPage {
  items: FeedItem[];
  pagination: Pagination;
  nextPage: number | null;
}

// ── Sidebar response types ───────────────────────────

export interface TopCreator {
  rank: number;
  id: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  totalReactions: number;
}

export interface RecentFollowing {
  id: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  lastPostedAt: string;
}

// ── Response mapper ──────────────────────────────────

function mapFeed(raw: RawFeedResponse): FeedPage {
  const { page, totalPages } = raw.pagination;

  return {
    items: raw.data,
    pagination: raw.pagination,
    nextPage: page < totalPages ? page + 1 : null,
  };
}

// ── Feed API endpoints ───────────────────────────────

export const feedApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({

    // GET /feed
    getFeed: builder.query<FeedPage, FeedQueryArgs>({
      query: ({
        page = 1,
        limit = FEED_PAGE_SIZE,
        filters,
      }) => ({
        url: ROUTES.feed,
        method: "GET",
        params: {
          page,
          limit,
          ...filters,
        },
      }),

      transformResponse: mapFeed,

      providesTags: (result) => [
        "Post",
        ...(result?.items
          .filter((item) => item.type === "POST")
          .map(({ id }) => ({
            type: "Post" as const,
            id,
          })) ?? []),
      ],
    }),

    // GET /feed/top-creators
    getTopCreators: builder.query<TopCreator[], void>({
      query: () => ({
        url: ROUTES.topCreators,
        method: "GET",
      }),

      transformResponse: (
        raw: ListResponse<TopCreator>
      ) => raw.data,

      providesTags: ["Post"],
    }),

    // GET /feed/following/recent
    getRecentFollowing: builder.query<
      RecentFollowing[],
      void
    >({
      query: () => ({
        url: ROUTES.recentFollowing,
        method: "GET",
      }),

      transformResponse: (
        raw: ListResponse<RecentFollowing>
      ) => raw.data,
    }),

  }),
});

// ── Export generated hooks ───────────────────────────

export const {
  useGetFeedQuery,
  useGetTopCreatorsQuery,
  useGetRecentFollowingQuery,
} = feedApi;