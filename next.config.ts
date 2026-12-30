import type { NextConfig } from "next";

<<<<<<< Updated upstream
const API_PROXY_TARGET =
  process.env.API_PROXY_TARGET ?? "https://j1ep3sextaqkrrapksv6oyd3.20.2.66.162.sslip.io";
=======
function normalizeBaseUrl(value: string): string {
  const withoutTrailingSlash = value.replace(/\/$/, "");
  return withoutTrailingSlash.startsWith("http://") ||
    withoutTrailingSlash.startsWith("https://")
    ? withoutTrailingSlash
    : `http://${withoutTrailingSlash}`;
}

const backendApiBaseUrl = normalizeBaseUrl(
  process.env.API_PROXY_TARGET ||
    process.env.API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    "localhost:5001",
);
const authServerBaseUrl = normalizeBaseUrl(
  process.env.NEXT_PUBLIC_AUTH_SERVER_BASE_URL || "localhost:9000",
);
>>>>>>> Stashed changes

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  //cacheComponents: true,
 // partialPrefetching: true,
  reactCompiler: true,
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${API_PROXY_TARGET}/api/:path*`,
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
