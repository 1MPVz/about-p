"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";

interface FocusTimerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentDurationSeconds: number;
  onSaveDuration: (minutes: number, seconds: number) => void;
}

const QUICK_PRESETS = [
  { label: "59:59", minutes: 59, seconds: 59 },
  { label: "45:00", minutes: 45, seconds: 0 },
  { label: "25:00", minutes: 25, seconds: 0 },
  { label: "15:00", minutes: 15, seconds: 0 },
  { label: "5:00", minutes: 5, seconds: 0 },
  { label: "0:10", minutes: 0, seconds: 10 },
];

export function FocusTimerModal({
  isOpen,
  onClose,
  currentDurationSeconds,
  onSaveDuration,
}: FocusTimerModalProps) {
  const [mounted, setMounted] = useState(false);
  const [minutesInput, setMinutesInput] = useState("59");
  const [secondsInput, setSecondsInput] = useState("59");

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const mins = Math.floor(currentDurationSeconds / 60);
    const secs = currentDurationSeconds % 60;
    setMinutesInput(String(mins));
    setSecondsInput(String(secs).padStart(2, "0"));
  }, [isOpen, currentDurationSeconds]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen, onClose]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const mins = Math.max(0, Math.min(59, Number(minutesInput) || 0));
    const secs = Math.max(0, Math.min(59, Number(secondsInput) || 0));
    onSaveDuration(mins, secs);
    onClose();
  };

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="timer-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-sm dark:bg-black/60"
        >
          <motion.div
            key="timer-modal-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="timer-modal-title"
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(event) => event.stopPropagation()}
            className="relative w-full max-w-sm rounded-2xl border border-neutral-200 bg-[#fafafa]/95 p-6 text-neutral-900 shadow-2xl backdrop-blur-md dark:border-neutral-800 dark:bg-[#0d1016]/95 dark:text-neutral-100"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="font-mono text-[11px] uppercase tracking-widest text-neutral-500 dark:text-neutral-400">
                  Desk Timer
                </p>
                <h2
                  id="timer-modal-title"
                  className="text-lg font-medium tracking-tight text-neutral-900 dark:text-neutral-100"
                >
                  Set countdown time
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close timer settings"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-neutral-500 transition-colors hover:bg-neutral-200/70 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
              >
                <svg
                  width="16"
                  height="16"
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

            <form onSubmit={handleSubmit} className="mt-5 space-y-5">
              {/* MM : SS numeric inputs */}
              <div className="flex items-center justify-center gap-3">
                <label className="flex flex-col items-center gap-1.5">
                  <input
                    type="number"
                    min={0}
                    max={59}
                    value={minutesInput}
                    onChange={(event) => setMinutesInput(event.target.value)}
                    aria-label="Minutes"
                    className="w-24 rounded-xl border border-neutral-300 bg-white py-3 text-center font-mono text-2xl font-medium text-neutral-900 focus:border-teal-600 focus:outline-none dark:border-neutral-700 dark:bg-[#090b0f] dark:text-teal-100 dark:focus:border-teal-400"
                  />
                  <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    Min (0–59)
                  </span>
                </label>

                <span className="pb-5 font-mono text-2xl text-neutral-400 dark:text-neutral-500">
                  :
                </span>

                <label className="flex flex-col items-center gap-1.5">
                  <input
                    type="number"
                    min={0}
                    max={59}
                    value={secondsInput}
                    onChange={(event) => setSecondsInput(event.target.value)}
                    aria-label="Seconds"
                    className="w-24 rounded-xl border border-neutral-300 bg-white py-3 text-center font-mono text-2xl font-medium text-neutral-900 focus:border-teal-600 focus:outline-none dark:border-neutral-700 dark:bg-[#090b0f] dark:text-teal-100 dark:focus:border-teal-400"
                  />
                  <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    Sec (0–59)
                  </span>
                </label>
              </div>

              {/* Quick presets */}
              <div className="space-y-2">
                <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                  Quick presets
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {QUICK_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        onSaveDuration(preset.minutes, preset.seconds);
                        onClose();
                      }}
                      className="rounded-lg border border-neutral-200 bg-white py-1.5 font-mono text-xs text-neutral-800 transition-colors hover:border-teal-600 hover:text-neutral-950 dark:border-neutral-800 dark:bg-[#131822] dark:text-neutral-200 dark:hover:border-teal-400/70 dark:hover:text-white"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-neutral-300 px-4 py-2 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-200/60 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-neutral-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-neutral-700 dark:bg-teal-400 dark:text-[#090d12] dark:hover:bg-teal-300"
                >
                  Set timer
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
