"use client";

import { motion, type Variants } from "framer-motion";

const supportJourney = [
  {
    command: "$ prodtrix request --new",
    detail: "→ Choose your course and support topic...",
    status: "✓ Request created · ready for routing",
  },
  {
    command: "$ prodtrix route --department",
    detail: "→ Matching your request with the right team...",
    status: "✓ Department notified · coordinator assigned",
  },
  {
    command: "$ prodtrix track --updates",
    detail: "→ Checking the latest progress on your request...",
    status: "✓ Live status available · no inbox searching",
  },
  {
    command: "$ prodtrix resolve --summary",
    detail: "→ Preparing your guidance and next actions...",
    status: "✓ Support summary shared · journey complete",
  },
];

const journeyCardVariants: Variants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 180, damping: 22 },
  },
};

export function JourneySection() {
  return (
    <section className="relative mx-auto mt-24 w-full max-w-5xl border-t border-border/70 pb-6 pt-16 md:mt-32 md:pb-8 md:pt-20">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
        className="mx-auto max-w-xl text-center"
      >
        <p className="theme-label">A CLEAR SUPPORT JOURNEY</p>
        <h2 className="mt-3 text-3xl font-semibold tracking-tight text-foreground md:text-4xl">
          Every request has a clear next step.
        </h2>
        <p className="mt-4 text-base leading-7 text-muted-foreground">
          Follow your support request from submission to a shared guidance
          summary—without losing the context along the way.
        </p>
      </motion.div>

      <motion.div
        className="mx-auto mt-12 flex w-full max-w-4xl flex-col gap-10 md:mt-16 md:gap-14"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.12 }}
        transition={{ staggerChildren: 0.12 }}
      >
        {supportJourney.map((step, index) => (
          <motion.article
            key={step.command}
            variants={journeyCardVariants}
            whileHover={{ y: -5 }}
            className={`theme-terminal group relative w-full max-w-[34rem] overflow-hidden transition-shadow duration-300 hover:shadow-[0_22px_55px_hsl(var(--primary)/0.18)] ${
              index % 2 === 0
                ? "self-start md:translate-x-8"
                : "self-end md:-translate-x-8"
            }`}
          >
            <div className="absolute left-0 top-0 h-full w-1 bg-primary/70 opacity-60 transition-opacity duration-300 group-hover:opacity-100" />
            <div className="flex items-center border-b border-border px-4 py-3">
              <span className="text-xs text-muted-foreground">ProdTrix CLI</span>
              <span className="ml-auto font-mono text-[11px] text-muted-foreground/70">
                0{index + 1}
              </span>
            </div>

            <div className="space-y-2 px-6 py-6 font-mono text-[13px] leading-6 sm:px-7 sm:text-sm sm:leading-7">
              <p className="font-semibold text-foreground">{step.command}</p>
              <p className="text-muted-foreground">{step.detail}</p>
              <p className="text-primary">{step.status}</p>
              <div className="mt-3 h-5 w-2.5 rounded-full bg-primary/70 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
            </div>
          </motion.article>
        ))}
      </motion.div>
    </section>
  );
}
