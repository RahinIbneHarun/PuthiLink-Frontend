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
        ● JOIN STUDENT HELP
      </motion.div>

      <motion.div variants={itemVariants} className="space-y-3">
        <h1 className="text-4xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
          Join the student help
          <br />
          platform and get
          <span className="theme-heading-accent"> support faster.</span>
        </h1>
      </motion.div>

      <motion.p
        variants={itemVariants}
        className="max-w-xl text-lg leading-8 text-muted-foreground"
      >
        Create an account to request help, connect with departments, and stay
        supported throughout your academic journey.
      </motion.p>

      <motion.div
        variants={itemVariants}
        className="flex flex-wrap items-center gap-4 pt-2"
      >
        <p className="text-muted-foreground">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-primary hover:underline"
          >
            Sign in
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
