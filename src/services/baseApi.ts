import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { getAccessToken, setAccessToken } from "./tokenStore";

const REFRESH_ROUTE = "/auth/refresh";

// Base transport: cookie session always, plus a Bearer header when the
// backend hands out an access token in the response body.
const rawQuery = fetchBaseQuery({
    // Keep browser requests same-origin so Next can apply its /api rewrite.
    baseUrl: process.env.NEXT_PUBLIC_API_URL ?? "/api",
    credentials: "include", //Enables cookie transmission
    prepareHeaders: (headers) => {
        const token = getAccessToken();
        if (token) headers.set("Authorization", `Bearer ${token}`);
        return headers;
    },
});

let refreshPromise: Promise<boolean> | null = null;
let refreshUnavailable = false;

/**
 * On 401: ask the backend to refresh once, then replay the original request.
 * Concurrent 401s share a single in-flight refresh so rotating refresh tokens
 * aren't invalidated by parallel calls.
 * - Cookie auth → the refresh succeeds silently, the retry carries the new cookie.
 * - Body-token auth → the new access token is stored and sent as a header.
 * - If the backend returns 404 for the refresh route, stop retrying it for the session.
 * The retry result is never re-checked, so this cannot loop.
 */
const baseQueryWithReauth: typeof rawQuery = async (args, api, extraOptions) => {
    let result = await rawQuery(args, api, extraOptions);

    const requestedUrl = typeof args === "string" ? args : args.url;
    const isRefreshCall = requestedUrl === REFRESH_ROUTE;

    if (result.error?.status === 401 && !isRefreshCall && !refreshUnavailable) {
        if (!refreshPromise) {
            refreshPromise = (async () => {
                const refresh = await rawQuery({ url: REFRESH_ROUTE, method: "POST" }, api, extraOptions);
                if (refresh.error) {
                    if (refresh.error.status === 404) refreshUnavailable = true;
                    setAccessToken(null);
                    return false;
                }
                const renewed = refresh.data as { accessToken?: string } | undefined;
                if (renewed?.accessToken) setAccessToken(renewed.accessToken);
                return true;
            })().finally(() => {
                refreshPromise = null;
            });
        }

        const refreshed = await refreshPromise;
        if (refreshed) {
            result = await rawQuery(args, api, extraOptions);
        }
    }

    return result;
};

// Defines common HTTP communication configuration
export const baseApi = createApi({
    reducerPath: "baseApi",//defines the name under which RTK Query's reducer will be registered in the Redux store

    baseQuery: baseQueryWithReauth, //RTK Query communication with the backend (401 → refresh → retry)

    // Cache tags shared by every injected endpoint. Required because createApi's
    // TagTypes default is `never` — endpoints can't reference tags not listed here.
    tagTypes: [
        "Post",
        "Saved",
        "Comment",
        "Profile",
        "Creator",
        "Friend",
        "Follow",
        "Notification",
        "Verification",
    ],

    endpoints: () => ({}),
})
