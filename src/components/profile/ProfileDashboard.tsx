"use client";

import { BarChart3 } from "lucide-react";
import { useGetMyDashboardQuery } from "@/features/profile/profileApi";

/** Dashboard stats & weekly activity backed by GET /users/me/dashboard. */
export function ProfileDashboard() {
  const { data, isLoading, isError } = useGetMyDashboardQuery();

  if (isLoading) {
    return <div className="theme-card h-44 animate-pulse" aria-busy="true" />;
  }

  if (isError || !data) {
    return (
      <div className="theme-card px-5 py-6 text-center text-sm text-muted-foreground">
        Couldn&apos;t load dashboard stats.
      </div>
    );
  }

  const { statistics, weeklyActivity } = data;

  const cards = [
    { label: "Posts", value: statistics.totalPosts },
    { label: "Likes", value: statistics.totalLikes },
    { label: "Followers", value: statistics.totalFollowers },
    { label: "Requests", value: statistics.totalRequests },
  ];

  return <ActivityDashboardCard cards={cards} weeklyActivity={weeklyActivity} />;
}

export function ActivityDashboardCard({
  cards,
  weeklyActivity,
}: {
  cards: { label: string; value: number }[];
  weeklyActivity: { date: string; day: string; count: number }[];
}) {
  const maxCount = Math.max(1, ...weeklyActivity.map((d) => d.count));

  return (
    <section aria-labelledby="profile-dashboard" className="theme-card space-y-4 p-5">
      <div className="flex items-center gap-2">
        <BarChart3 className="h-4 w-4 text-primary" />
        <h2 id="profile-dashboard" className="text-sm font-semibold text-foreground">
          Activity Dashboard
        </h2>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {cards.map((c) => (
          <div key={c.label} className="rounded-xl border border-border bg-muted/30 p-3">
            <p className="text-xs text-muted-foreground">{c.label}</p>
            <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">
              {c.value.toLocaleString()}
            </p>
          </div>
        ))}
      </div>

      {weeklyActivity.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-medium text-muted-foreground">Last 7 days</p>
          <div className="grid grid-cols-7 items-end gap-1.5" role="list" aria-label="Weekly activity">
            {weeklyActivity.map((d) => {
              const heightPct = d.count > 0 ? Math.max(14, Math.round((d.count / maxCount) * 100)) : 6;
              return (
                <div key={d.date} role="listitem" className="flex flex-col items-center gap-1" title={`${d.day}: ${d.count}`}>
                  <div className="flex h-16 w-full items-end justify-center">
                    <div
                      className={
                        d.count > 0
                          ? "w-full max-w-6 rounded-t-md bg-primary transition-all"
                          : "w-full max-w-6 rounded-t-md bg-muted"
                      }
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-muted-foreground">{d.day}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
