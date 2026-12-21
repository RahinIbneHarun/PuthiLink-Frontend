"use client";

import Link from "next/link";

/** Shared error card for profile sections: session expired → login, otherwise retry. */
export function ProfileError({
  unauthorized,
  onRetry,
  className = "",
}: {
  unauthorized?: boolean;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <section role="alert" className={`theme-card p-6 text-center ${className}`}>
      <h2 className="font-semibold text-black dark:text-white">
        {unauthorized ? "You're signed out" : "Couldn't load your profile"}
      </h2>
      <p className="mt-1 text-sm text-black/60 dark:text-white/50">
        {unauthorized ? "Log in again to see your profile." : "Check your connection and the API, then try again."}
      </p>
      {unauthorized ? (
        <Link href="/login" className="mt-4 inline-flex h-9 items-center rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground">
          Log in
        </Link>
      ) : (
        onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-4 inline-flex h-9 items-center rounded-full border border-border px-4 text-sm font-medium hover:bg-muted"
          >
            Retry
          </button>
        )
      )}
    </section>
  );
}
