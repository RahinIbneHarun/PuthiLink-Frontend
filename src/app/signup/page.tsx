"use client";

import { FormSection } from "@/components/signup/form-section";
import {
  HeroSection,
  containerVariants,
} from "@/components/signup/hero-section";
import { motion } from "framer-motion";

export default function SignupPage() {
  return (
    <section className="relative flex min-h-screen w-full items-center justify-center overflow-hidden px-4 py-16 sm:px-6 lg:px-8">
      <div className="pointer-events-none absolute left-1/2 top-[-10%] h-[500px] w-[900px] -translate-x-1/2 bg-primary/20 blur-[140px] dark:block hidden" />

      <motion.div
        className="grid w-full max-w-7xl items-center gap-14 lg:grid-cols-[1.05fr_0.95fr]"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <HeroSection />
        <FormSection />
      </motion.div>
    </section>
  );
}
