"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { NAV_ITEMS, type TabId } from "@/data/content";
import { LandingScreen } from "./LandingScreen";
import { TopNav } from "./TopNav";
import { AboutSection } from "./AboutSection";
import { ProjectsSection } from "./ProjectsSection";
import { NotesSection } from "./NotesSection";
import { FocusSection } from "./FocusSection";
import { FocusPlayerProvider, useFocusPlayer } from "./FocusPlayerContext";
import {
  FocusTimerProvider,
  formatTimerDisplay,
  useFocusTimer,
} from "./FocusTimerContext";

function AppShellInner() {
  const [view, setView] = useState<"landing" | "main">("landing");
  const [activeTab, setActiveTab] = useState<TabId>(NAV_ITEMS[0].id);
  const { isPlaying } = useFocusPlayer();
  const {
    remainingSeconds,
    isRunning: isTimerRunning,
    isFinished: isTimerFinished,
    dismissNotification,
    restart,
  } = useFocusTimer();

  const activeNavItem =
    NAV_ITEMS.find((item) => item.id === activeTab) ?? NAV_ITEMS[0];
  const isFocusMode = activeTab === "focus";

  const handleSelectTab = (tab: TabId) => {
    setActiveTab(tab);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <div className="min-h-screen">
      <AnimatePresence mode="wait">
        {view === "landing" ? (
          <LandingScreen key="landing" onStart={() => setView("main")} />
        ) : (
          <motion.div
            key="main"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="flex min-h-screen flex-col"
          >
            <TopNav
              activeTab={activeTab}
              onSelectTab={handleSelectTab}
              onReturnHome={() => setView("landing")}
              isFocusPlaying={isPlaying}
              isFocusMode={isFocusMode}
              timerBadge={
                isTimerRunning && !isFocusMode
                  ? formatTimerDisplay(remainingSeconds)
                  : undefined
              }
            />

            {isFocusMode ? (
              <motion.main
                key="focus-fullscreen"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="relative flex-1"
              >
                <FocusSection />
              </motion.main>
            ) : (
              <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-12 sm:py-16">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {activeTab === "about" && (
                      <AboutSection title={activeNavItem.label} />
                    )}
                    {activeTab === "projects" && (
                      <ProjectsSection title={activeNavItem.label} />
                    )}
                    {activeTab === "notes" && (
                      <NotesSection title={activeNavItem.label} />
                    )}
                  </motion.div>
                </AnimatePresence>
              </main>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* In-app 0:00 Focus Timer Notification Banner (works across all tabs) */}
      <AnimatePresence>
        {isTimerFinished && (
          <motion.div
            key="timer-finished-toast"
            role="alert"
            aria-live="assertive"
            initial={{ opacity: 0, y: -16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="fixed right-4 top-20 z-50 w-[calc(100vw-2rem)] max-w-xs rounded-2xl border border-amber-500/60 bg-white/95 p-4 text-neutral-900 shadow-2xl backdrop-blur-md dark:border-amber-400/60 dark:bg-[#0d1016]/95 dark:text-neutral-100"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-amber-600 dark:text-amber-300">
                  0:00 · Time&apos;s up
                </p>
                <p className="text-sm text-neutral-700 dark:text-neutral-200">
                  Focus timer finished. Take a quick break or start another
                  session.
                </p>
              </div>
              <button
                type="button"
                onClick={dismissNotification}
                aria-label="Dismiss timer notification"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-neutral-500 transition-colors hover:bg-neutral-200/70 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-white"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </button>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={restart}
                className="flex-1 rounded-lg bg-neutral-900 px-3 py-1.5 font-mono text-[11px] font-medium text-white transition-colors hover:bg-neutral-700 dark:bg-teal-400 dark:text-[#090d12] dark:hover:bg-teal-300"
              >
                Restart
              </button>
              <button
                type="button"
                onClick={dismissNotification}
                className="flex-1 rounded-lg border border-neutral-300 px-3 py-1.5 font-mono text-[11px] font-medium text-neutral-700 transition-colors hover:bg-neutral-200/60 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
              >
                Dismiss
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function AppShell() {
  return (
    <FocusPlayerProvider>
      <FocusTimerProvider>
        <AppShellInner />
      </FocusTimerProvider>
    </FocusPlayerProvider>
  );
}
