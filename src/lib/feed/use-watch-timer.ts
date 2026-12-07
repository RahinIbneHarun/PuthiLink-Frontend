"use client";

import { useEffect, useRef, useState } from "react";
import { useAddWatchSecondsMutation, useRecordViewMutation } from "@/features/posts/postsApi";

/** Viewport dwelling with no interaction for longer than this pauses the timer. */
export const INACTIVITY_LIMIT_MS = 60_000;
const TICK_MS = 1_000;
const FLUSH_EVERY_S = 5;

const ACTIVITY_EVENTS = ["mousemove", "mousedown", "keydown", "scroll", "touchstart", "wheel"] as const;

/**
 * Records one view for `postId` and accumulates *active* reading seconds.
 * The timer pauses when the tab is hidden or the user has been idle for
 * more than 60s, so time left on screen doesn't inflate the Value-Add score.
 * Views and seconds are sent to the API (RTK Query), not browser storage.
 */
export function useWatchTimer(postId: string | undefined) {
  const [recordView] = useRecordViewMutation();
  const [addWatchSeconds] = useAddWatchSecondsMutation();
  const [activeSeconds, setActiveSeconds] = useState(0);
  const [paused, setPaused] = useState(false);
  const recordedFor = useRef<string | null>(null);

  useEffect(() => {
    // Guard against React strict-mode double effects counting two views.
    if (!postId || recordedFor.current === postId) return;
    recordedFor.current = postId;
    recordView(postId);
  }, [postId, recordView]);

  useEffect(() => {
    if (!postId) return;

    let lastActivity = Date.now();
    let pending = 0;
    const markActive = () => {
      lastActivity = Date.now();
    };
    ACTIVITY_EVENTS.forEach((e) => window.addEventListener(e, markActive, { passive: true }));
    document.addEventListener("visibilitychange", markActive);

    const flush = () => {
      if (pending > 0) {
        addWatchSeconds({ postId, seconds: pending });
        pending = 0;
      }
    };

    const interval = window.setInterval(() => {
      const idle = Date.now() - lastActivity > INACTIVITY_LIMIT_MS;
      const inactive = document.visibilityState !== "visible" || idle;
      setPaused(inactive);
      if (inactive) return;
      pending += TICK_MS / 1000;
      setActiveSeconds((s) => s + TICK_MS / 1000);
      if (pending >= FLUSH_EVERY_S) flush();
    }, TICK_MS);

    return () => {
      window.clearInterval(interval);
      ACTIVITY_EVENTS.forEach((e) => window.removeEventListener(e, markActive));
      document.removeEventListener("visibilitychange", markActive);
      flush();
    };
  }, [postId, addWatchSeconds]);

  return { activeSeconds, paused };
}
