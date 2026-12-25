import { baseApi } from "@/services/baseApi";
import type { Pagination } from "@/features/feed/feedApi";

const ROUTES = {
  search: "/search",
} as const;

export type SearchType = "all" | "people" | "post" | "request" | "topic";

export interface SearchParams {
  q: string;
  type?: SearchType;
  page?: number;
  limit?: number;
}

export interface SearchGroup<T> {
  data: T[];
  pagination: Pagination;
}

export interface SearchPerson {
  id: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  bio: string | null;
  isFollowing: boolean;
}

export interface SearchPost {
  id: string;
  title: string;
  content: string;
  postType: string;
  topic: string;
  chapter: string | null;
  lesson: string | null;
  thumbnailUrl: string | null;
  createdAt: string;
  author: {
    id: string;
    firstName: string;
    lastName: string;
    avatarUrl: string | null;
  };
}

export interface SearchRequest {
  id: string;
  topic: string;
  chapter: string | null;
  lesson: string | null;
  description: string;
  status: string;
  createdAt: string;
  author: {
    id: string;
    firstName: string;
    lastName: string;
    avatarUrl: string | null;
  };
}

export interface SearchTopic {
  topic: string;
  contentCount: number;
}

export interface SearchResult {
  query: string;
  type: SearchType;
  people: SearchGroup<SearchPerson> | null;
  posts: SearchGroup<SearchPost> | null;
  requests: SearchGroup<SearchRequest> | null;
  topics: SearchGroup<SearchTopic> | null;
}

interface RawSearchResponse {
  message: string;
  data: SearchResult;
}

/** Global Search endpoint (Feed API Reference §8). */
export const searchApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    /** GET /search?q=&type=&page=&limit= */
    search: builder.query<SearchResult, SearchParams>({
      query: ({ q, type = "all", page = 1, limit = 10 }) => ({
        url: ROUTES.search,
        method: "GET",
        params: { q: q.trim(), type, page, limit },
      }),
      transformResponse: (raw: RawSearchResponse) => raw.data,
    }),
  }),
});

export const { useSearchQuery, useLazySearchQuery } = searchApi;
