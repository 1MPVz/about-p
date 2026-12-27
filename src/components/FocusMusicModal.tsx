"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { FOCUS_CONTENT, type FocusTrack } from "@/data/content";

interface FocusMusicModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentTrack: FocusTrack;
  customTracks: FocusTrack[];
  isPlaying: boolean;
  onSelectTrack: (track: FocusTrack) => void;
  onSubmitCustomUrl: (url: string) => Promise<{ ok: boolean; error?: string }>;
  onRemoveCustomTrack: (id: string) => void;
}

export function FocusMusicModal({
  isOpen,
  onClose,
  currentTrack,
  customTracks,
  isPlaying,
  onSelectTrack,
  onSubmitCustomUrl,
  onRemoveCustomTrack,
}: FocusMusicModalProps) {
  const [mounted, setMounted] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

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

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!urlInput.trim() || submitting) return;

    setSubmitting(true);
    setFormError(null);

    const result = await onSubmitCustomUrl(urlInput);
    setSubmitting(false);

    if (result.ok) {
      setUrlInput("");
      onClose();
    } else {
      setFormError(result.error ?? "Could not load that YouTube link.");
    }
  };

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="focus-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm dark:bg-black/70"
        >
          <motion.div
            key="focus-modal-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="focus-modal-title"
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(event) => event.stopPropagation()}
            className="relative max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-neutral-200 bg-[#fafafa] p-6 shadow-xl dark:border-neutral-800 dark:bg-[#111113] sm:p-7"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="font-mono text-[11px] uppercase tracking-widest text-neutral-500 dark:text-neutral-400">
                  Monitor Audio
                </p>
                <h2
                  id="focus-modal-title"
                  className="text-lg font-medium tracking-tight text-neutral-900 dark:text-neutral-100"
                >
                  Choose focus music
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close music picker"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-neutral-500 transition-colors hover:bg-neutral-200/70 hover:text-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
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

            {/* Paste any YouTube URL */}
            <form onSubmit={handleSubmit} className="mt-5 space-y-2">
              <label
                htmlFor="youtube-url-input"
                className="block font-mono text-[11px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400"
              >
                Your own YouTube link or video ID
              </label>
              <div className="flex gap-2">
                <input
                  id="youtube-url-input"
                  type="text"
                  value={urlInput}
                  onChange={(event) => {
                    setUrlInput(event.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="min-w-0 flex-1 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:focus:border-neutral-300"
                />
                <button
                  type="submit"
                  disabled={!urlInput.trim() || submitting}
                  className="shrink-0 rounded-lg bg-neutral-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-300"
                >
                  {submitting ? "Loading..." : "Play"}
                </button>
              </div>
              {formError && (
                <p className="text-xs text-red-600 dark:text-red-400">
                  {formError}
                </p>
              )}
            </form>

            {/* Starter Presets */}
            <div className="mt-6 space-y-2.5">
              <p className="font-mono text-[11px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Starter streams
              </p>
              <ul className="space-y-1.5">
                {FOCUS_CONTENT.presets.map((track) => {
                  const isActive = currentTrack.videoId === track.videoId;
                  return (
                    <li key={track.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectTrack(track);
                          onClose();
                        }}
                        className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                          isActive
                            ? "border-neutral-900 bg-neutral-900/5 dark:border-neutral-200 dark:bg-neutral-100/10"
                            : "border-neutral-200/90 hover:border-neutral-400 dark:border-neutral-800 dark:hover:border-neutral-600"
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-neutral-900 dark:text-neutral-100">
                            {track.title}
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                            {track.channel}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          {track.tag && (
                            <span className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-[10px] uppercase text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400">
                              {track.tag}
                            </span>
                          )}
                          {isActive && (
                            <span className="font-mono text-[10px] font-medium uppercase text-neutral-900 dark:text-neutral-100">
                              {isPlaying ? "Playing" : "Selected"}
                            </span>
                          )}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* User Added Tracks */}
            {customTracks.length > 0 && (
              <div className="mt-6 space-y-2.5">
                <p className="font-mono text-[11px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                  Your saved links
                </p>
                <ul className="space-y-1.5">
                  {customTracks.map((track) => {
                    const isActive = currentTrack.videoId === track.videoId;
                    return (
                      <li
                        key={track.id}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 transition-colors ${
                          isActive
                            ? "border-neutral-900 bg-neutral-900/5 dark:border-neutral-200 dark:bg-neutral-100/10"
                            : "border-neutral-200/90 hover:border-neutral-400 dark:border-neutral-800 dark:hover:border-neutral-600"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onSelectTrack(track);
                            onClose();
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <p className="truncate text-sm font-medium text-neutral-900 dark:text-neutral-100">
                            {track.title}
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                            {track.channel}
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveCustomTrack(track.id)}
                          aria-label={`Remove ${track.title}`}
                          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-neutral-400 transition-colors hover:bg-neutral-200/70 hover:text-neutral-900 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
                        >
                          <svg
                            width="13"
                            height="13"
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
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
