import { baseApi } from "@/services/baseApi";

interface LoginRequest {
  email: string;
  password: string;
}

interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

interface LoginResponse {
  message: string;
  status: boolean;
}

export interface AuthUser {
  id: string;
  email: string;
  role: string;
}

// Defines authentication API operations
export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    login: builder.mutation<LoginResponse, LoginRequest>({
      query: (credentials) => ({
        url: "/auth/login",
        method: "POST",
        body: credentials,
      }),
    }),

    // Placeholder route — swap for the real backend route in one place.
    register: builder.mutation<LoginResponse, RegisterRequest>({
      query: (account) => ({
        url: "/auth/register",
        method: "POST",
        body: account,
      }),
    }),

    getMe: builder.query<AuthUser, void>({
      query: () => ({
        url: "/auth/me",
        method: "GET",
      }),
    }),

    logout: builder.mutation<LoginResponse, void>({
      query: () => ({
        url: "/auth/logout",
        method: "POST",
      }),
    }),
  }),
});

export const {
  useLoginMutation,
  useRegisterMutation,
  useGetMeQuery,
  useLazyGetMeQuery,
  useLogoutMutation,
} = authApi;