"use client";

import { useEffect } from "react";
import { feedApi } from "@/features/feed/feedApi";
import { incrementNewPosts } from "@/features/feed/feedUiSlice";
import { socialApi } from "@/features/social/socialApi";
import { useAppDispatch, useAppStore } from "@/hooks/redux";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");
const STREAM_URL = `${API_BASE}/feed/stream`;
const DEMO_INTERVAL_MS = 45_000;

interface NewPostEvent {
  creatorId: string;
  postId?: string;
  title?: string;
}

/**
 * Subscribes to the server-sent event channel that announces new uploads by
 * followed creators and bumps their "[X] new posts" pill without reloading the
 * feed. When the backend stream is unreachable in development, a lightweight
 * simulator stands in so the sidebar behaviour can still be exercised.
 *
 * The stream itself stays a raw EventSource (RTK Query doesn't own sockets);
 * on an event it bumps the local pill counter and invalidates the
 * notifications cache so the bell refetches.
 */
export function useFollowingStream() {
  const dispatch = useAppDispatch();
  const store = useAppStore();

  useEffect(() => {
    if (typeof window === "undefined") return;

    const followedIds = () => {
      const { data } = feedApi.endpoints.getFeed.select({ page: 1 })(store.getState());
      const ids = new Set<string>();
      for (const item of data?.items ?? []) {
        if (item.author.isFollowing) ids.add(item.author.id);
      }
      return Array.from(ids);
    };

    const handle = ({ creatorId, postId }: NewPostEvent) => {
      if (!followedIds().includes(creatorId)) return;
      dispatch(incrementNewPosts(creatorId));
      // Server owns notifications — refetch them instead of crafting client copies.
      dispatch(socialApi.util.invalidateTags(["Notification"]));
      void postId;
    };

    let demoTimer: number | undefined;
    const startDemo = () => {
      if (process.env.NODE_ENV === "production" || demoTimer) return;
      demoTimer = window.setInterval(() => {
        const following = followedIds();
        if (!following.length) return;
        handle({ creatorId: following[Math.floor(Math.random() * following.length)] });
      }, DEMO_INTERVAL_MS);
    };

    let opened = false;
    let source: EventSource | undefined;
    try {
      source = new EventSource(STREAM_URL, { withCredentials: true });
      source.onopen = () => {
        opened = true;
      };
      source.addEventListener("new-post", (e) => {
        try {
          handle(JSON.parse((e as MessageEvent).data));
        } catch {
          /* ignore malformed payloads */
        }
      });
      source.onerror = () => {
        // Never connected: backend has no stream, fall back. Otherwise let
        // EventSource auto-reconnect.
        if (!opened) {
          source?.close();
          startDemo();
        }
      };
    } catch {
      startDemo();
    }

    return () => {
      source?.close();
      if (demoTimer) window.clearInterval(demoTimer);
    };
  }, [dispatch, store]);
}
