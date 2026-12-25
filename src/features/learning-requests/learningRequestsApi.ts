import { baseApi } from "@/services/baseApi";

const ROUTES = {
  list: "/learning-requests",
  detail: (id: string) => `/learning-requests/${id}`,
  status: (id: string) => `/learning-requests/${id}/status`,
} as const;

export interface LearningRequest {
  id: string;
  userId: string;
  topic: string;
  chapter: string | null;
  lesson: string | null;
  description: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateLearningRequestInput {
  topic: string;
  chapter?: string;
  lesson?: string;
  description: string;
}

export type UpdateLearningRequestInput = Partial<CreateLearningRequestInput>;

export interface LearningRequestsPage {
  data: LearningRequest[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

/** Learning Request endpoints (Feed API Reference §7). */
export const learningRequestsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    /** GET /learning-requests?page=&limit= */
    getLearningRequests: builder.query<
      LearningRequestsPage,
      { page?: number; limit?: number } | void
    >({
      query: (args) => ({
        url: ROUTES.list,
        method: "GET",
        params: { page: 1, limit: 10, ...(args ?? {}) },
      }),
      providesTags: ["Post"],
    }),

    /** GET /learning-requests/:id */
    getLearningRequest: builder.query<LearningRequest, string>({
      query: (id) => ({
        url: ROUTES.detail(id),
        method: "GET",
      }),
      providesTags: (_result, _error, id) => [{ type: "Post", id }],
    }),

    /** POST /learning-requests (returns saved request directly) */
    createLearningRequest: builder.mutation<LearningRequest, CreateLearningRequestInput>({
      query: (body) => ({
        url: ROUTES.list,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Post"],
    }),

    /** PATCH /learning-requests/:id */
    updateLearningRequest: builder.mutation<
      LearningRequest,
      { id: string; changes: UpdateLearningRequestInput }
    >({
      query: ({ id, changes }) => ({
        url: ROUTES.detail(id),
        method: "PATCH",
        body: changes,
      }),
      invalidatesTags: ["Post"],
    }),

    /** DELETE /learning-requests/:id */
    deleteLearningRequest: builder.mutation<{ message?: string }, string>({
      query: (id) => ({
        url: ROUTES.detail(id),
        method: "DELETE",
      }),
      invalidatesTags: ["Post"],
    }),

    /** PATCH /learning-requests/:id/status (super admin only) */
    updateLearningRequestStatus: builder.mutation<
      LearningRequest,
      { id: string; status: string }
    >({
      query: ({ id, status }) => ({
        url: ROUTES.status(id),
        method: "PATCH",
        body: { status },
      }),
      invalidatesTags: ["Post"],
    }),
  }),
});

export const {
  useGetLearningRequestsQuery,
  useGetLearningRequestQuery,
  useCreateLearningRequestMutation,
  useUpdateLearningRequestMutation,
  useDeleteLearningRequestMutation,
  useUpdateLearningRequestStatusMutation,
} = learningRequestsApi;
