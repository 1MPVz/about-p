"use client";

import { motion } from "framer-motion";
import { NAV_ITEMS, SITE_CONFIG, type TabId } from "@/data/content";
import { ThemeToggle } from "./ThemeToggle";

interface TopNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onReturnHome: () => void;
}

export function TopNav({
  activeTab,
  onSelectTab,
  onReturnHome,
}: TopNavProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-neutral-200/80 bg-[#fafafa]/80 backdrop-blur-md transition-colors dark:border-neutral-800/80 dark:bg-[#0b0b0c]/80">
      <div className="mx-auto grid h-16 max-w-4xl grid-cols-[1fr_auto_1fr] items-center px-6">
        <div className="flex justify-start">
          <button
            type="button"
            onClick={onReturnHome}
            className="text-sm font-medium tracking-tight text-neutral-500 transition-colors hover:text-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:rounded dark:text-neutral-400 dark:hover:text-neutral-100"
            title="Return to welcome screen"
          >
            {SITE_CONFIG.brand}
          </button>
        </div>

        <nav aria-label="Primary" className="flex items-center gap-6 sm:gap-8">
          {NAV_ITEMS.map((item) => {
            const isActive = item.id === activeTab;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? "page" : undefined}
                className={`relative py-1.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:rounded ${
                  isActive
                    ? "font-medium text-neutral-900 dark:text-neutral-100"
                    : "text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200"
                }`}
              >
                {item.label}
                {isActive && (
                  <motion.span
                    layoutId="active-nav-underline"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="absolute inset-x-0 -bottom-[1px] h-[1.5px] bg-neutral-900 dark:bg-neutral-100"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex justify-end">
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
