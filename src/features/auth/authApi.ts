import { baseApi } from "@/services/baseApi";
import { setAccessToken } from "@/services/tokenStore";

/**
 * Auth routes — the single place to swap in the final backend paths.
 * Base URL comes from NEXT_PUBLIC_API_URL.
 */
const ROUTES = {
  register: "/auth/register",
  login: "/auth/login",
  me: "/auth/me",
  verifyEmail: "/auth/verify-email",
  forgotPassword: "/auth/forgot-password",
  resetPassword: "/auth/reset-password",
  changePassword: "/auth/change-password",
  refresh: "/auth/refresh", // must match REFRESH_ROUTE in services/baseApi.ts
  logout: "/auth/logout",
} as const;

interface LoginRequest {
  email: string;
  password: string;
}

/** Backend stores first_name / last_name separately (users table). */
interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

interface LoginResponse {
  message: string;
  status: boolean;
  /** Present when the backend issues a body token; absent under cookie auth. */
  accessToken?: string;
  access_token?: string;
}

export interface AuthUser {
  id: string;
  email: string;
  role: string;
}

/** Keeps the body-issued access token in memory (no-op under cookie auth). */
async function captureToken(
  queryFulfilled: Promise<{
    data: LoginResponse | { accessToken?: string; access_token?: string; token?: string; data?: { accessToken?: string; access_token?: string; token?: string } };
  }>,
) {
  try {
    const { data } = await queryFulfilled;
    const obj = (data && typeof data === "object" ? data : {}) as {
      accessToken?: string;
      access_token?: string;
      token?: string;
      data?: { accessToken?: string; access_token?: string; token?: string };
    };
    const token = obj.accessToken ?? obj.access_token ?? obj.token ?? obj.data?.accessToken ?? obj.data?.access_token ?? obj.data?.token;
    if (token) setAccessToken(token);
  } catch {
    /* failed auth leaves any previous token untouched */
  }
}

// Defines authentication API operations
export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    login: builder.mutation<LoginResponse, LoginRequest>({
      query: (credentials) => ({
        url: ROUTES.login,
        method: "POST",
        body: credentials,
      }),
      onQueryStarted: (_, { queryFulfilled }) => captureToken(queryFulfilled),
    }),

    register: builder.mutation<LoginResponse, RegisterRequest>({
      query: (account) => ({
        url: ROUTES.register,
        method: "POST",
        body: account,
      }),
      onQueryStarted: (_, { queryFulfilled }) => captureToken(queryFulfilled),
    }),

    getMe: builder.query<AuthUser, void>({
      query: () => ({
        url: ROUTES.me,
        method: "GET",
      }),
      transformResponse: (raw: unknown): AuthUser => {
        const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
        const inner = (
          obj.data && typeof obj.data === "object"
            ? obj.data
            : obj.user && typeof obj.user === "object"
              ? obj.user
              : obj
        ) as Record<string, unknown>;
        return {
          id: String(inner.id ?? inner.userId ?? inner.sub ?? ""),
          email: String(inner.email ?? ""),
          role: String(inner.role ?? ""),
        };
      },
    }),

    refresh: builder.mutation<{ accessToken?: string }, void>({
      query: () => ({
        url: ROUTES.refresh,
        method: "POST",
      }),
      onQueryStarted: (_, { queryFulfilled }) => captureToken(queryFulfilled),
    }),

    verifyEmail: builder.mutation<LoginResponse, { token: string }>({
      query: (body) => ({
        url: ROUTES.verifyEmail,
        method: "POST",
        body,
      }),
    }),

    forgotPassword: builder.mutation<LoginResponse, { email: string }>({
      query: (body) => ({
        url: ROUTES.forgotPassword,
        method: "POST",
        body,
      }),
    }),

    resetPassword: builder.mutation<LoginResponse, { token: string; newPassword: string }>({
      query: (body) => ({
        url: ROUTES.resetPassword,
        method: "POST",
        body: { token: body.token, password: body.newPassword },
      }),
    }),

    changePassword: builder.mutation<LoginResponse, { currentPassword: string; newPassword: string }>({
      query: (body) => ({
        url: ROUTES.changePassword,
        method: "PATCH",
        body,
      }),
    }),

    logout: builder.mutation<LoginResponse, void>({
      query: () => ({
        url: ROUTES.logout,
        method: "POST",
      }),
      onQueryStarted: async (_, { queryFulfilled }) => {
        try {
          await queryFulfilled;
        } catch {
          /* clear locally even if the server call failed — the user is leaving */
        }
        setAccessToken(null);
      },
    }),
  }),
});

export const {
  useLoginMutation,
  useRegisterMutation,
  useGetMeQuery,
  useLazyGetMeQuery,
  useVerifyEmailMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useChangePasswordMutation,
  useLogoutMutation,
} = authApi;
