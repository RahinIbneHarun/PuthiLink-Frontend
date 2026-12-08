import type { NextConfig } from "next";

function normalizeBaseUrl(value: string): string {
  const withoutTrailingSlash = value.replace(/\/$/, "");
  return withoutTrailingSlash.startsWith("http://") ||
    withoutTrailingSlash.startsWith("https://")
    ? withoutTrailingSlash
    : `http://${withoutTrailingSlash}`;
}

const backendApiBaseUrl = normalizeBaseUrl(
  process.env.NEXT_PUBLIC_API_BASE_URL || "localhost:5001",
);
const authServerBaseUrl = normalizeBaseUrl(
  process.env.NEXT_PUBLIC_AUTH_SERVER_BASE_URL || "localhost:9000",
);

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**" },
      { protocol: "http", hostname: "**" },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/backend-api/:path*",
        destination: `${backendApiBaseUrl}/:path*`,
      },
      {
        source: "/auth-api/:path*",
        destination: `${authServerBaseUrl}/:path*`,
      },
    ];
  },
};

export default nextConfig;
