"use client";

import { motion } from "framer-motion";
import { NAV_ITEMS, SITE_CONFIG, type TabId } from "@/data/content";
import logoDark from "@/assets/logo-dark.png";
import logoLight from "@/assets/logo-light.png";
import { ThemeToggle } from "./ThemeToggle";

interface TopNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onReturnHome: () => void;
  isFocusPlaying?: boolean;
  isFocusMode?: boolean;
  timerBadge?: string;
}

export function TopNav({
  activeTab,
  onSelectTab,
  onReturnHome,
  isFocusPlaying = false,
  isFocusMode = false,
  timerBadge,
}: TopNavProps) {
  return (
    <header
      className={
        isFocusMode
          ? "fixed inset-x-0 top-0 z-30 border-b border-white/10 bg-[#080a0e]/55 backdrop-blur-md transition-colors"
          : "sticky top-0 z-30 border-b border-neutral-200/80 bg-[#fafafa]/80 backdrop-blur-md transition-colors dark:border-neutral-800/80 dark:bg-[#0b0b0c]/80"
      }
    >
      <div className="mx-auto grid h-16 max-w-4xl grid-cols-[1fr_auto_1fr] items-center px-4 sm:px-6">
        <div className="flex justify-start">
          <button
            type="button"
            onClick={onReturnHome}
            aria-label={`${SITE_CONFIG.brand} — Return to welcome screen`}
            title="Return to welcome screen"
            className="inline-flex items-center justify-center rounded-md p-1 opacity-85 transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400"
          >
            {isFocusMode ? (
              <img
                src={logoDark.src}
                alt={SITE_CONFIG.brand}
                width={28}
                height={28}
                className="h-7 w-7 object-contain"
              />
            ) : (
              <>
                <img
                  src={logoLight.src}
                  alt={SITE_CONFIG.brand}
                  width={28}
                  height={28}
                  className="block h-7 w-7 object-contain dark:hidden"
                />
                <img
                  src={logoDark.src}
                  alt={SITE_CONFIG.brand}
                  width={28}
                  height={28}
                  className="hidden h-7 w-7 object-contain dark:block"
                />
              </>
            )}
          </button>
        </div>

        <nav aria-label="Primary" className="flex items-center gap-4 sm:gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive = item.id === activeTab;
            const showPlayingDot =
              item.id === "focus" && isFocusPlaying && !isActive;

            const buttonClass = isFocusMode
              ? isActive
                ? "font-medium text-neutral-100"
                : "text-neutral-400 hover:text-neutral-200"
              : isActive
                ? "font-medium text-neutral-900 dark:text-neutral-100"
                : "text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200";

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? "page" : undefined}
                className={`relative inline-flex items-center gap-1.5 py-1.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:rounded ${buttonClass}`}
              >
                <span>{item.label}</span>
                {item.id === "focus" && timerBadge && (
                  <span className="rounded bg-teal-500/15 px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-teal-600 dark:text-teal-300">
                    {timerBadge}
                  </span>
                )}
                {showPlayingDot && (
                  <span
                    aria-label="Music playing"
                    className="h-1.5 w-1.5 animate-pulse rounded-full bg-teal-500 dark:bg-teal-400"
                  />
                )}
                {isActive && (
                  <motion.span
                    layoutId="active-nav-underline"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className={
                      isFocusMode
                        ? "absolute inset-x-0 -bottom-[1px] h-[1.5px] bg-neutral-100"
                        : "absolute inset-x-0 -bottom-[1px] h-[1.5px] bg-neutral-900 dark:bg-neutral-100"
                    }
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
