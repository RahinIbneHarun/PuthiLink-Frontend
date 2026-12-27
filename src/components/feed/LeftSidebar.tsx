"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useGetFeedQuery } from "@/features/feed/feedApi";
import { useMyProfile } from "@/lib/profile/use-profile";
import { filtersFromParams, filtersToQuery } from "@/lib/feed/utils";
import { cn } from "@/lib/utils";
import { FeedIcon } from "./FeedIcon";
import { SidebarPanel } from "./SidebarPanel";

/** Desktop (≥1024px) left rail: profile summary and dynamic topic chips. */
export function LeftSidebar() {
  const router = useRouter();
  const params = useSearchParams();
  const filters = useMemo(() => filtersFromParams(params), [params]);
  const activeTopic = filters.topic || "All";

  const { profile } = useMyProfile();
  const { data: feedPage } = useGetFeedQuery({ page: 1 });

  const topics = useMemo(() => {
    const set = new Set<string>();
    for (const item of feedPage?.items ?? []) {
      if (item.topic?.trim()) set.add(item.topic.trim());
    }
    if (filters.topic && !set.has(filters.topic)) set.add(filters.topic);
    return ["All", ...Array.from(set).sort()];
  }, [feedPage, filters.topic]);

  const selectTopic = (topic: string) => {
    const next = { ...filters, topic: topic === "All" ? "" : topic };
    router.push(`/feed${filtersToQuery(next)}`);
  };

  const displayName = profile?.name || "Your Profile";
  const initial = displayName.charAt(0).toUpperCase() || "P";
  const subtitle = profile?.bio || "View your profile";

  return (
    <>
      {/* Mobile / Tablet (<1024px): horizontal scrollable topic chips */}
      <div className="pt-4 lg:hidden">
        <div
          role="region"
          aria-label="Topics"
          className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {topics.map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => selectTopic(topic)}
              aria-pressed={activeTopic === topic}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1 text-xs transition-colors",
                activeTopic === topic
                  ? "border-transparent bg-primary text-primary-foreground"
                  : "border-border text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {topic}
            </button>
          ))}
        </div>
      </div>

      {/* Desktop (≥1024px): sticky left rail */}
      <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-64 shrink-0 space-y-4 overflow-y-auto py-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:block">
        <Link
          href="/admin/profile"
          aria-label="Open your profile"
          title="Open your profile"
          className="block rounded-2xl outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          <SidebarPanel className="flex flex-col items-center py-5 text-center transition-colors hover:bg-muted">
            {profile?.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.avatarUrl}
                alt={displayName}
                className="mb-3 size-12 rounded-full object-cover"
              />
            ) : (
              <span className="mb-3 flex size-12 items-center justify-center rounded-full bg-primary text-base font-medium text-primary-foreground">
                {initial}
              </span>
            )}
            <p className="line-clamp-1 text-sm font-medium text-foreground">{displayName}</p>
            <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{subtitle}</p>
          </SidebarPanel>
        </Link>

        <SidebarPanel title="Topics" icon={<FeedIcon name="school-time" />}>
          <div className="mt-3 flex flex-wrap gap-2">
            {topics.map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={() => selectTopic(topic)}
                aria-pressed={activeTopic === topic}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs transition-colors",
                  activeTopic === topic
                    ? "border-transparent bg-primary text-primary-foreground"
                    : "border-border text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {topic}
              </button>
            ))}
          </div>
        </SidebarPanel>
      </aside>
    </>
  );
}
