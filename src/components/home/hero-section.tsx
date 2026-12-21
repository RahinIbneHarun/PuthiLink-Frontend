"use client";

import { motion, type Variants } from "framer-motion";
import Link from "next/link";

export const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.12 },
  },
};

export const itemVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 260, damping: 24 },
  },
};

export function HeroSection() {
  return (
    <div className="max-w-2xl space-y-8">
      <motion.div variants={itemVariants} className="theme-label">
        ● ProdTrix PLATFORM
      </motion.div>

      <motion.div variants={itemVariants} className="space-y-2">
        <h1 className="text-5xl md:text-7xl font-semibold tracking-tight leading-[1.05] text-foreground">
          ProdTrix brings
          <br />
          clarity to every
          <br />
          <span className="theme-heading-accent">academic support need.</span>
        </h1>
      </motion.div>

      <motion.p
        variants={itemVariants}
        className="max-w-xl text-lg leading-8 text-muted-foreground"
      >
        A dependable support experience for students and departments, with
        faster routing, clearer updates, and smarter coordination across every
        step of the journey.
      </motion.p>

      <motion.div variants={itemVariants} className="flex flex-wrap gap-3">
        <Link
          href="/signup"
          className="inline-flex items-center justify-center rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
        >
          Create account
        </Link>
        <Link
          href="/support"
          className="inline-flex items-center justify-center rounded-full border border-border bg-card px-6 py-3 text-sm font-semibold text-foreground transition hover:bg-muted"
        >
          Explore support
        </Link>
      </motion.div>

      <div className="flex w-full max-w-3xl flex-col gap-4">
        <motion.div
          variants={itemVariants}
          className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 text-base leading-relaxed text-muted-foreground shadow-sm"
        >
          <div className="absolute left-0 top-0 h-full w-1 bg-primary/70" />
          <div className="relative z-10 pl-2">
            <p className="font-semibold text-foreground">
              ProdTrix brings a focused academic support experience to every
              student and department.
            </p>
            <p className="mt-2 max-w-prose">
              From guidance requests to follow-up coordination, the platform
              keeps support organized, clear, and aligned with the project
              theme.
            </p>
          </div>
        </motion.div>

        <motion.div
          variants={itemVariants}
          className="relative w-full overflow-hidden rounded-2xl border border-border bg-card p-6 text-base leading-relaxed text-muted-foreground shadow-sm"
        >
          <div className="relative z-10">
            <p className="font-semibold text-foreground">
              Structured guidance for every support journey.
            </p>
            <p className="mt-2 max-w-prose">
              Keep requests, updates, and follow-ups aligned with a calm and
              clearly organized experience.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
