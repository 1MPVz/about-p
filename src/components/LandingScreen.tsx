"use client";

import { motion } from "framer-motion";
import { SITE_CONFIG } from "@/data/content";

interface LandingScreenProps {
  onStart: () => void;
}

export function LandingScreen({ onStart }: LandingScreenProps) {
  return (
    <motion.section
      key="landing"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="flex min-h-screen flex-col items-center justify-center px-6 text-center"
    >
      <div className="flex flex-col items-center">
        <h1 className="text-4xl font-medium tracking-tight text-neutral-900 dark:text-neutral-100 sm:text-5xl md:text-6xl leading-[1.15]">
          {SITE_CONFIG.landing.line1}
          <br />
          {SITE_CONFIG.landing.line2}
        </h1>

        <motion.button
          type="button"
          onClick={onStart}
          whileTap={{ scale: 0.98 }}
          className="mt-10 inline-flex items-center justify-center rounded-full border border-neutral-900 bg-neutral-900 px-7 py-2.5 text-sm font-medium text-white transition-colors duration-200 hover:bg-neutral-700 hover:border-neutral-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#fafafa] dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-300 dark:hover:border-neutral-300 dark:focus-visible:ring-offset-[#0b0b0c]"
        >
          {SITE_CONFIG.landing.ctaLabel}
        </motion.button>
      </div>
    </motion.section>
  );
}
