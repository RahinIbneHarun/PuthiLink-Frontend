"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";
import { FeedIcon } from "../FeedIcon";
import { BrandLogo } from "@/components/brand-logo";
import { activeFilterCount, filtersFromParams, filtersToQuery } from "@/lib/feed/utils";
import { cn } from "@/lib/utils";
import { FilterDrawer } from "./FilterDrawer";
import { FriendsLink } from "./FriendsLink";
import { GlobalSearchDropdown } from "../GlobalSearch";
import { HeaderIconButton } from "./HeaderIconButton";
import { NotificationsMenu } from "./NotificationsMenu";
import { SystemDrawer } from "./SystemDrawer";

export function FeedHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const filters = filtersFromParams(params);
  const filterCount = activeFilterCount(filters);
  const onFeed = pathname === "/feed";

  const [query, setQuery] = useState(filters.q);
  const [filterOpen, setFilterOpen] = useState(false);
  const [mobileSearch, setMobileSearch] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const searchWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSearchFocused(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  // Keep the box in sync with back/forward navigation (adjust-during-render).
  const [prevQ, setPrevQ] = useState(filters.q);
  if (filters.q !== prevQ) {
    setPrevQ(filters.q);
    setQuery(filters.q);
  }

  // Live-search while on the feed; elsewhere the user submits with Enter.
  useEffect(() => {
    if (!onFeed || query === filters.q) return;
    const t = setTimeout(() => {
      router.replace(`/feed${filtersToQuery({ ...filters, q: query.trim() })}`, { scroll: false });
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, onFeed]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchFocused(false);
    router.push(`/feed${filtersToQuery({ ...filters, q: query.trim() })}`);
    inputRef.current?.blur();
  };

  const goBack = () => {
    if (window.history.length > 1) router.back();
    else router.push("/feed");
  };

  const onLogo = (e: React.MouseEvent) => {
    e.preventDefault();
    setQuery("");
    if (onFeed && !params.toString()) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      router.push("/feed");
      window.scrollTo({ top: 0 });
    }
  };

  const searchBox = (
    <div ref={searchWrapRef} className="relative w-full">
      <form onSubmit={submit} role="search" className="relative w-full">
        <FeedIcon name="magnifying-glass" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onFocus={() => setSearchFocused(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setSearchFocused(true);
          }}
          placeholder="Search content, subjects, chapters, creators…"
          aria-label="Search"
          className="h-10 w-full rounded-full border border-border bg-muted/60 pl-9 pr-12 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:bg-background focus:ring-2 focus:ring-ring/30 [&::-webkit-search-cancel-button]:hidden"
        />
        <button
          type="button"
          onClick={() => setFilterOpen(true)}
          aria-label={filterCount ? `Filters, ${filterCount} active` : "Filters"}
          title="Filters"
          className={cn(
            "absolute right-1 top-1/2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-full transition-colors",
            filterCount ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          <SlidersHorizontal className="size-4" />
          {filterCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-destructive text-xs font-bold text-destructive-foreground">
              {filterCount}
            </span>
          )}
        </button>
      </form>
      <GlobalSearchDropdown
        query={query}
        open={searchFocused}
        onSelect={() => setSearchFocused(false)}
      />
    </div>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-1.5 px-3 sm:gap-2 sm:px-4">
        <HeaderIconButton label="Go back" onClick={goBack}>
          <FeedIcon name="back-button" className="size-5" />
        </HeaderIconButton>

        <Link href="/feed" onClick={onLogo} className="flex shrink-0 items-center gap-2" aria-label="ProdTrix — back to top of feed">
          <BrandLogo className="h-8 w-8 rounded-lg" />
          <span className="hidden text-lg font-semibold tracking-tight md:inline">ProdTrix</span>
        </Link>

        <div className="mx-2 hidden min-w-0 flex-1 sm:block md:mx-6">
          <div className="mx-auto max-w-xl">{searchBox}</div>
        </div>
        <div className="flex-1 sm:hidden" />

        <HeaderIconButton
          label="Search"
          className="sm:hidden"
          onClick={() => setMobileSearch((v) => !v)}
          aria-expanded={mobileSearch}
        >
          {mobileSearch ? <X /> : <FeedIcon name="magnifying-glass" className="size-5" />}
        </HeaderIconButton>
        <FriendsLink />
        <NotificationsMenu />
        <SystemDrawer />
      </div>

      {mobileSearch && <div className="border-t border-border px-3 py-2 sm:hidden">{searchBox}</div>}

      <FilterDrawer open={filterOpen} onOpenChange={setFilterOpen} />
    </header>
  );
}
