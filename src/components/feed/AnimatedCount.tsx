"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { formatCompact } from "@/lib/feed/utils";

/** Number that slides in from below when it grows and from above when it shrinks. */
export function AnimatedCount({ value }: { value: number }) {
  const [values, setValues] = useState({ current: value, previous: value });
  if (value !== values.current) {
    setValues({ current: value, previous: values.current });
  }
  const direction = value >= values.previous ? 1 : -1;
  const changed = value !== values.previous;

  return (
    <span className="inline-flex overflow-hidden tabular-nums">
      <motion.span
        key={value}
        initial={changed ? { y: direction * 10, opacity: 0 } : false}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.18 }}
      >
        {formatCompact(value)}
      </motion.span>
    </span>
  );
}
