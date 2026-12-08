"use client";

import { motion } from "framer-motion";
import { itemVariants } from "./hero-section";

export function CliSection() {
  return (
    <motion.div variants={itemVariants} className="w-full">
      <div className="theme-terminal w-full max-w-3xl ml-auto">
        <div className="flex items-center px-4 py-3 border-b border-border">
          <span className="text-sm text-muted-foreground">ProdTrix CLI</span>
        </div>

        <div className="p-6 md:p-8 font-mono text-sm md:text-base leading-8 text-foreground">
          <div>$ prodtrix connect --support</div>
          <div className="text-muted-foreground">
            → Routing your request to the right team...
          </div>
          <div className="text-muted-foreground">
            → Checking active support updates...
          </div>
          <div className="text-primary">
            ✓ Request received • Priority assigned • 2 min avg response
          </div>
          <div className="text-muted-foreground">
            → Preparing guidance summary...
          </div>
          <div className="text-primary">
            ✓ Summary shared: prodtrix-support-guide.pdf
          </div>
          <div className="mt-2 w-3 h-6 rounded-full bg-primary/70 animate-pulse" />
        </div>
      </div>
    </motion.div>
  );
}
