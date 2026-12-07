import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { getAccessToken, setAccessToken } from "./tokenStore";

const REFRESH_ROUTE = "/auth/refresh";

// Base transport: cookie session always, plus a Bearer header when the
// backend hands out an access token in the response body.
const rawQuery = fetchBaseQuery({
    baseUrl: process.env.NEXT_PUBLIC_API_URL,
    credentials: "include", //Enables cookie transmission
    prepareHeaders: (headers) => {
        const token = getAccessToken();
        if (token) headers.set("Authorization", `Bearer ${token}`);
        return headers;
    },
});

/**
 * On 401: ask the backend to refresh once, then replay the original request.
 * - Cookie auth → the refresh succeeds silently, the retry carries the new cookie.
 * - Body-token auth → the new access token is stored and sent as a header.
 * The retry result is never re-checked, so this cannot loop.
 */
const baseQueryWithReauth: typeof rawQuery = async (args, api, extraOptions) => {
    let result = await rawQuery(args, api, extraOptions);

    const requestedUrl = typeof args === "string" ? args : args.url;
    const isRefreshCall = requestedUrl === REFRESH_ROUTE;

    if (result.error?.status === 401 && !isRefreshCall) {
        const refresh = await rawQuery({ url: REFRESH_ROUTE, method: "POST" }, api, extraOptions);
        if (refresh.error) {
            // Session is truly gone — drop the token so later requests don't carry it.
            setAccessToken(null);
        } else {
            const renewed = refresh.data as { accessToken?: string } | undefined;
            if (renewed?.accessToken) setAccessToken(renewed.accessToken);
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
