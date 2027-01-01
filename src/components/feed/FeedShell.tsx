"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { Toaster } from "sonner";
import { FeedHeader } from "./header/FeedHeader";
import { LeftSidebar } from "./LeftSidebar";
import { RightSidebar } from "./RightSidebar";

/** Pages that get their own full page: header only, no left or right side rails. */
const STANDALONE_ROUTES = ["/feed/saved", "/feed/create"];
const STANDALONE_PREFIXES = ["/feed/creator/"];

/** Layout for every /feed route: sticky universal header, plus the side rails unless the page is standalone. */
export function FeedShell({ children }: { children: React.ReactNode }) {
  const { resolvedTheme } = useTheme();
  const pathname = usePathname();
  const standalone =
    STANDALONE_ROUTES.includes(pathname) ||
    STANDALONE_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Suspense fallback={<div className="h-16 border-b border-border" />}>
        <FeedHeader />
      </Suspense>
      {standalone ? (
        <main className="w-full px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      ) : (
        <div className="w-full px-4 sm:px-6 lg:flex lg:items-start lg:gap-6 lg:px-8">
          <Suspense fallback={<aside className="hidden w-64 shrink-0 lg:block" />}>
            <LeftSidebar />
          </Suspense>
          <main className="min-w-0 flex-1 py-6">{children}</main>
          <RightSidebar />
        </div>
      )}
      <Toaster
        position="bottom-center"
        theme={resolvedTheme === "dark" ? "dark" : "light"}
        richColors
        closeButton
      />
    </div>
  );
}
