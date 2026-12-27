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

function AppShellInner() {
  const [view, setView] = useState<"landing" | "main">("landing");
  const [activeTab, setActiveTab] = useState<TabId>(NAV_ITEMS[0].id);
  const { isPlaying } = useFocusPlayer();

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
    </div>
  );
}

export function AppShell() {
  return (
    <FocusPlayerProvider>
      <AppShellInner />
    </FocusPlayerProvider>
  );
}
