"use client";

import { motion, type Variants } from "framer-motion";
import Link from "next/link";

export const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants: Variants = {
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
        ● WELCOME BACK
      </motion.div>

      <motion.div variants={itemVariants} className="space-y-3">
        <h1 className="text-4xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
          Welcome back to
          <br />
          your support space
        </h1>
      </motion.div>

      <motion.p
        variants={itemVariants}
        className="max-w-xl text-lg leading-8 text-muted-foreground"
      >
        Sign in to get quick guidance, track support requests, and keep your
        academic journey organized.
      </motion.p>

      <motion.div
        variants={itemVariants}
        className="flex flex-wrap items-center gap-4 pt-2"
      >
        <Link
          href="/signup"
          className="theme-button-primary px-6 py-3 font-medium transition-all"
        >
          Create account
        </Link>
      </motion.div>
    </div>
  );
}
