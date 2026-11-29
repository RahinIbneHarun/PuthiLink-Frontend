import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

// Defines common HTTP communication configuration
export const baseApi = createApi({
    reducerPath: "baseApi",

    baseQuery: fetchBaseQuery({
        baseUrl: process.env.NEXT_PUBLIC_API_URL,
        credentials: "include",//Enables cookie transmission
    }),

    endpoints: () => ({}),
})