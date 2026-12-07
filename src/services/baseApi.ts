import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

// Defines common HTTP communication configuration
export const baseApi = createApi({
    reducerPath: "baseApi",//defines the name under which RTK Query's reducer will be registered in the Redux store

    baseQuery: fetchBaseQuery({ //defines how RTK Query will communicate with the backend.
        baseUrl: process.env.NEXT_PUBLIC_API_URL,
        credentials: "include",//Enables cookie transmission
    }),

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