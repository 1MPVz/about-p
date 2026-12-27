"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { FOCUS_CONTENT, type FocusTrack } from "@/data/content";

interface FocusMusicModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentTrack: FocusTrack;
  displayTitle: string;
  customTracks: FocusTrack[];
  isPlaying: boolean;
  isBuffering: boolean;
  volume: number;
  isMuted: boolean;
  playerError: string | null;
  onTogglePlay: () => void;
  onVolumeChange: (volume: number) => void;
  onToggleMute: () => void;
  onSelectTrack: (track: FocusTrack) => void;
  onSubmitCustomUrl: (url: string) => Promise<{ ok: boolean; error?: string }>;
  onSelectLocalFile: (file: File) => void;
  onRemoveCustomTrack: (id: string) => void;
}

export function FocusMusicModal({
  isOpen,
  onClose,
  currentTrack,
  displayTitle,
  customTracks,
  isPlaying,
  isBuffering,
  volume,
  isMuted,
  playerError,
  onTogglePlay,
  onVolumeChange,
  onToggleMute,
  onSelectTrack,
  onSubmitCustomUrl,
  onSelectLocalFile,
  onRemoveCustomTrack,
}: FocusMusicModalProps) {
  const [mounted, setMounted] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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
    } else {
      setFormError(result.error ?? "Could not load that audio link.");
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onSelectLocalFile(file);
    }
    event.target.value = "";
  };

  if (!mounted) return null;

  const displayVolume = isMuted ? 0 : volume;
  const isAdFreeCurrent = currentTrack.source !== "youtube";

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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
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
            className="relative max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-neutral-800 bg-[#0d1016]/95 p-6 text-neutral-100 shadow-2xl backdrop-blur-md sm:p-7"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <p className="font-mono text-[11px] uppercase tracking-widest text-neutral-400">
                    Monitor Audio
                  </p>
                  {isAdFreeCurrent && (
                    <span className="rounded bg-teal-400/15 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-teal-300">
                      Ad-Free
                    </span>
                  )}
                </div>
                <h2
                  id="focus-modal-title"
                  className="text-lg font-medium tracking-tight text-neutral-100"
                >
                  Focus music & controls
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close music picker"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-500"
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

            {/* Now Playing + Play/Pause + Volume Bar */}
            <div className="mt-5 space-y-3.5 rounded-xl border border-neutral-800 bg-[#131822]/85 p-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onTogglePlay}
                  aria-label={isPlaying ? "Pause music" : "Play music"}
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-400 text-[#090d12] transition-colors hover:bg-teal-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300"
                >
                  {isPlaying ? (
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <rect x="6" y="4" width="4" height="16" rx="1" />
                      <rect x="14" y="4" width="4" height="16" rx="1" />
                    </svg>
                  ) : (
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      aria-hidden="true"
                      className="translate-x-[1px]"
                    >
                      <polygon points="6,4 20,12 6,20" />
                    </svg>
                  )}
                </button>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-neutral-100">
                    {displayTitle}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-neutral-400">
                    {isBuffering
                      ? "Connecting to stream..."
                      : `${currentTrack.channel} · ${isPlaying ? "Playing" : "Paused"}`}
                  </p>
                </div>
              </div>

              {/* Volume Adjust Bar */}
              <div className="flex items-center gap-3 border-t border-neutral-800/90 pt-3">
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={displayVolume === 0 ? "Unmute" : "Mute"}
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-neutral-100"
                >
                  {displayVolume === 0 ? (
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                      <line x1="22" x2="16" y1="9" y2="15" />
                      <line x1="16" x2="22" y1="9" y2="15" />
                    </svg>
                  ) : (
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                    </svg>
                  )}
                </button>

                <input
                  type="range"
                  min={0}
                  max={100}
                  value={displayVolume}
                  onChange={(event) =>
                    onVolumeChange(Number(event.target.value))
                  }
                  aria-label="Volume"
                  className="h-1.5 flex-1 cursor-pointer accent-teal-400"
                />

                <span className="w-9 text-right font-mono text-[11px] text-neutral-400">
                  {displayVolume}%
                </span>
              </div>

              {playerError && (
                <p className="font-mono text-xs text-red-400">{playerError}</p>
              )}
            </div>

            {/* Ad-Free Commercial-Free Starter Radio */}
            <div className="mt-6 space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                  Ad-free 24/7 focus radio
                </p>
                <span className="font-mono text-[10px] text-teal-300/80">
                  Zero ads
                </span>
              </div>
              <ul className="space-y-1.5">
                {FOCUS_CONTENT.presets.map((track) => {
                  const isActive = currentTrack.id === track.id;
                  return (
                    <li key={track.id}>
                      <button
                        type="button"
                        onClick={() => onSelectTrack(track)}
                        className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                          isActive
                            ? "border-teal-400/70 bg-teal-400/10"
                            : "border-neutral-800 hover:border-neutral-600"
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-neutral-100">
                            {track.title}
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] text-neutral-400">
                            {track.channel}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          {isActive ? (
                            <span className="font-mono text-[10px] font-medium uppercase text-teal-300">
                              {isPlaying ? "Playing" : "Selected"}
                            </span>
                          ) : (
                            track.tag && (
                              <span className="rounded bg-neutral-800 px-1.5 py-0.5 font-mono text-[10px] uppercase text-neutral-400">
                                {track.tag}
                              </span>
                            )
                          )}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Play Your Own Audio (Local File or Stream URL / YouTube) */}
            <div className="mt-6 space-y-3 border-t border-neutral-800/80 pt-5">
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                  Your own music
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-700 bg-[#131822] px-2.5 py-1 font-mono text-[11px] text-neutral-200 transition-colors hover:border-teal-400/70 hover:text-white"
                >
                  <span>+ Pick local MP3</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="audio/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>

              <form onSubmit={handleSubmit} className="space-y-2">
                <div className="flex gap-2">
                  <input
                    id="custom-audio-input"
                    type="text"
                    value={urlInput}
                    onChange={(event) => {
                      setUrlInput(event.target.value);
                      if (formError) setFormError(null);
                    }}
                    placeholder="Direct audio URL (ad-free) or YouTube link..."
                    className="min-w-0 flex-1 rounded-lg border border-neutral-700 bg-[#090b0f] px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-teal-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!urlInput.trim() || submitting}
                    className="shrink-0 rounded-lg bg-neutral-100 px-4 py-2 text-xs font-medium text-neutral-900 transition-colors hover:bg-neutral-300 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {submitting ? "Loading..." : "Play"}
                  </button>
                </div>
                <p className="font-mono text-[10px] leading-relaxed text-neutral-500">
                  Radio stations, local MP3/audio files, and direct stream URLs
                  play 100% ad-free. YouTube links may still show YouTube ads.
                </p>
                {formError && (
                  <p className="text-xs text-red-400">{formError}</p>
                )}
              </form>
            </div>

            {/* User Added Links */}
            {customTracks.length > 0 && (
              <div className="mt-5 space-y-2">
                <p className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                  Your saved links
                </p>
                <ul className="space-y-1.5">
                  {customTracks.map((track) => {
                    const isActive = currentTrack.id === track.id;
                    return (
                      <li
                        key={track.id}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 transition-colors ${
                          isActive
                            ? "border-teal-400/70 bg-teal-400/10"
                            : "border-neutral-800 hover:border-neutral-600"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onSelectTrack(track)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <p className="truncate text-sm font-medium text-neutral-100">
                            {track.title}
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] text-neutral-400">
                            {track.channel}
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveCustomTrack(track.id)}
                          aria-label={`Remove ${track.title}`}
                          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-neutral-500 transition-colors hover:bg-neutral-800 hover:text-neutral-100"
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
