import type { NextConfig } from "next";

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

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
  },
  reactCompiler: true,
  async rewrites() {
    const apiDestination = backendApiBaseUrl.endsWith("/api")
      ? backendApiBaseUrl
      : `${backendApiBaseUrl}/api`;
    return [
      {
        source: "/api/:path*",
        destination: `${apiDestination}/:path*`,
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
