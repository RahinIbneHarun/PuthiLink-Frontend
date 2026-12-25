"use client";

import { CliSection } from "@/components/home/cli-section";
import { HeroSection, containerVariants } from "@/components/home/hero-section";
import { JourneySection } from "@/components/home/journey-section";
import { motion } from "framer-motion";

export default function Home() {
  return (
    <div className="relative w-full px-4 py-10 sm:px-8 md:py-14 lg:px-12">
      <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[900px] h-[500px] bg-primary/20 blur-[140px] pointer-events-none dark:block hidden" />

      <motion.div
        className="w-full grid grid-cols-1 lg:grid-cols-2 gap-14 items-center"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        
        <HeroSection />
        <CliSection />

      </motion.div>

      <JourneySection />
    </div>
  );
}
