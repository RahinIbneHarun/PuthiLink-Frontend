"use client";

import { useEffect, useState } from "react";

/** Viewport dwelling with no interaction for longer than this pauses the timer. */
export const INACTIVITY_LIMIT_MS = 60_000;
const TICK_MS = 1_000;

const ACTIVITY_EVENTS = ["mousemove", "mousedown", "keydown", "scroll", "touchstart", "wheel"] as const;

/**
 * Accumulates *active* reading seconds while the tab is visible and the user is active.
 * Backend view/watch analytics endpoints will be wired here once implemented.
 */
export function useWatchTimer(postId: string | undefined) {
  const [activeSeconds, setActiveSeconds] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!postId) return;

    let lastActivity = Date.now();
    const markActive = () => {
      lastActivity = Date.now();
    };
    ACTIVITY_EVENTS.forEach((e) => window.addEventListener(e, markActive, { passive: true }));
    document.addEventListener("visibilitychange", markActive);

    const interval = window.setInterval(() => {
      const idle = Date.now() - lastActivity > INACTIVITY_LIMIT_MS;
      const inactive = document.visibilityState !== "visible" || idle;
      setPaused(inactive);
      if (inactive) return;
      setActiveSeconds((s) => s + TICK_MS / 1000);
    }, TICK_MS);

    return () => {
      window.clearInterval(interval);
      ACTIVITY_EVENTS.forEach((e) => window.removeEventListener(e, markActive));
      document.removeEventListener("visibilitychange", markActive);
    };
  }, [postId]);

  return { activeSeconds, paused };
}
