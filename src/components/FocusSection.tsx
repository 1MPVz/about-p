"use client";

import { useState } from "react";
import { FOCUS_CONTENT } from "@/data/content";
import { useFocusPlayer } from "./FocusPlayerContext";
import { PixelFocusScene } from "./PixelFocusScene";
import { FocusMusicModal } from "./FocusMusicModal";

interface FocusSectionProps {
  title: string;
}

export function FocusSection({ title }: FocusSectionProps) {
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const {
    currentTrack,
    customTracks,
    isPlaying,
    isBuffering,
    volume,
    isMuted,
    error,
    selectTrack,
    playCustomUrl,
    removeCustomTrack,
    togglePlay,
    setVolume,
    toggleMute,
  } = useFocusPlayer();

  return (
    <section aria-labelledby="focus-heading" className="space-y-6">
      <div className="space-y-2">
        <h1
          id="focus-heading"
          className="text-2xl font-medium tracking-tight text-neutral-900 dark:text-neutral-100 sm:text-3xl"
        >
          {title}
        </h1>
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          {FOCUS_CONTENT.subtitle}
        </p>
      </div>

      {/* 8-bit Pixel Art Looping Focus Scene */}
      <PixelFocusScene
        trackTitle={currentTrack.title}
        isPlaying={isPlaying}
        isBuffering={isBuffering}
        onMonitorClick={() => setIsPickerOpen(true)}
      />

      {/* Minimalist Audio Control Bar */}
      <div className="flex flex-col gap-4 rounded-xl border border-neutral-200/90 bg-white/70 px-4 py-3.5 dark:border-neutral-800/90 dark:bg-neutral-900/40 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? "Pause music" : "Play music"}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-neutral-900 bg-neutral-900 text-white transition-colors hover:bg-neutral-700 hover:border-neutral-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-300 dark:hover:border-neutral-300"
          >
            {isPlaying ? (
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <rect x="6" y="4" width="4" height="16" rx="1" />
                <rect x="14" y="4" width="4" height="16" rx="1" />
              </svg>
            ) : (
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
                className="translate-x-[1px]"
              >
                <polygon points="6,4 20,12 6,20" />
              </svg>
            )}
          </button>

          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-neutral-900 dark:text-neutral-100">
              {currentTrack.title}
            </p>
            <p className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
              {isBuffering
                ? "Connecting to YouTube..."
                : `${currentTrack.channel} · ${isPlaying ? "Playing" : "Paused"}`}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 sm:justify-end">
          {/* Volume Control */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted || volume === 0 ? "Unmute" : "Mute"}
              className="inline-flex h-7 w-7 items-center justify-center rounded-full text-neutral-500 transition-colors hover:bg-neutral-200/70 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
            >
              {isMuted || volume === 0 ? (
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
              value={isMuted ? 0 : volume}
              onChange={(event) => setVolume(Number(event.target.value))}
              aria-label="Volume"
              className="h-1 w-20 cursor-pointer accent-neutral-900 dark:accent-neutral-100"
            />
          </div>

          <button
            type="button"
            onClick={() => setIsPickerOpen(true)}
            className="shrink-0 rounded-full border border-neutral-300 px-3.5 py-1.5 font-mono text-[11px] font-medium text-neutral-700 transition-colors hover:border-neutral-900 hover:text-neutral-950 dark:border-neutral-700 dark:text-neutral-300 dark:hover:border-neutral-300 dark:hover:text-white"
          >
            Change track
          </button>
        </div>
      </div>

      {error && (
        <p className="font-mono text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <FocusMusicModal
        isOpen={isPickerOpen}
        onClose={() => setIsPickerOpen(false)}
        currentTrack={currentTrack}
        customTracks={customTracks}
        isPlaying={isPlaying}
        onSelectTrack={(track) => selectTrack(track, true)}
        onSubmitCustomUrl={playCustomUrl}
        onRemoveCustomTrack={removeCustomTrack}
      />
    </section>
  );
}
