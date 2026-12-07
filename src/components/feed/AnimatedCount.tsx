"use client";

import { useEffect, useRef } from "react";
import { formatCompact } from "@/lib/feed/utils";

/**
 * Number that slides in from below when it grows and from above when it shrinks.
 * The flip is animated imperatively with the Web Animations API so the previous
 * value can live in a ref that is only read inside the effect.
 */
export function AnimatedCount({ value }: { value: number }) {
  const spanRef = useRef<HTMLSpanElement>(null);
  const prevRef = useRef(value);

  useEffect(() => {
    const el = spanRef.current;
    const prev = prevRef.current;
    if (!el || prev === value) return;
    prevRef.current = value;
    const direction = value >= prev ? 1 : -1;
    el.animate(
      [
        { transform: `translateY(${direction * 10}px)`, opacity: 0 },
        { transform: "translateY(0)", opacity: 1 },
      ],
      { duration: 180, easing: "ease-out" },
    );
  }, [value]);

  return (
    <span className="inline-flex overflow-hidden tabular-nums">
      <span ref={spanRef}>{formatCompact(value)}</span>
    </span>
  );
}
