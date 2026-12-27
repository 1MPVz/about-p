"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { SITE_CONFIG } from "@/data/content";

export const MAX_TIMER_SECONDS = 59 * 60 + 59; // 59:59
const DEFAULT_TIMER_SECONDS = 59 * 60 + 59; // 59:59
const STORAGE_DURATION_KEY = "about-p-focus-timer-duration";

export function formatTimerDisplay(totalSeconds: number): string {
  const clamped = Math.max(0, Math.min(MAX_TIMER_SECONDS, Math.floor(totalSeconds)));
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

interface FocusTimerContextValue {
  durationSeconds: number;
  remainingSeconds: number;
  isRunning: boolean;
  isFinished: boolean;
  isRinging: boolean;
  startOrPause: () => void;
  reset: () => void;
  setDuration: (minutes: number, seconds: number) => void;
  dismissNotification: () => void;
  restart: () => void;
}

const FocusTimerContext = createContext<FocusTimerContextValue | null>(null);

export function FocusTimerProvider({ children }: { children: ReactNode }) {
  const [durationSeconds, setDurationSeconds] = useState(DEFAULT_TIMER_SECONDS);
  const [remainingSeconds, setRemainingSeconds] = useState(DEFAULT_TIMER_SECONDS);
  const [isRunning, setIsRunning] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [isRinging, setIsRinging] = useState(false);

  const endTimestampRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const alarmIntervalRef = useRef<number | null>(null);

  // Hydrate saved duration from localStorage.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_DURATION_KEY);
      if (saved !== null) {
        const parsed = Number(saved);
        if (
          !Number.isNaN(parsed) &&
          parsed >= 1 &&
          parsed <= MAX_TIMER_SECONDS
        ) {
          setDurationSeconds(parsed);
          setRemainingSeconds(parsed);
        }
      }
    } catch {
      // Ignore storage errors.
    }
  }, []);

  const ensureAudioContext = useCallback(() => {
    if (typeof window === "undefined") return null;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === "suspended") {
        void audioCtxRef.current.resume();
      }
      return audioCtxRef.current;
    } catch {
      return null;
    }
  }, []);

  const playChimeBurst = useCallback(() => {
    const ctx = ensureAudioContext();
    if (!ctx) return;

    // Pleasant retro 8-bit ascending chime (C5 -> E5 -> G5 -> C6)
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const now = ctx.currentTime;

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);

      gain.gain.setValueAtTime(0.0001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.32);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.34);
    });
  }, [ensureAudioContext]);

  const stopAlarm = useCallback(() => {
    if (alarmIntervalRef.current !== null) {
      window.clearInterval(alarmIntervalRef.current);
      alarmIntervalRef.current = null;
    }
    setIsRinging(false);
  }, []);

  const triggerFinishAlarmAndNotification = useCallback(() => {
    setIsFinished(true);
    setIsRinging(true);

    // Play immediate 8-bit alarm chime and repeat 3 more times unless dismissed
    playChimeBurst();
    let repeats = 0;
    if (alarmIntervalRef.current !== null) {
      window.clearInterval(alarmIntervalRef.current);
    }
    alarmIntervalRef.current = window.setInterval(() => {
      repeats += 1;
      if (repeats >= 4) {
        if (alarmIntervalRef.current !== null) {
          window.clearInterval(alarmIntervalRef.current);
          alarmIntervalRef.current = null;
        }
        setIsRinging(false);
        return;
      }
      playChimeBurst();
    }, 1800);

    // Fire native OS/browser Notification if granted
    if (
      typeof window !== "undefined" &&
      "Notification" in window &&
      Notification.permission === "granted"
    ) {
      try {
        new Notification(`${SITE_CONFIG.brand} — Focus Timer`, {
          body: "0:00 — Time's up! Your focus session is complete.",
        });
      } catch {
        // Fallback in-app toast is always visible.
      }
    }
  }, [playChimeBurst]);

  // Accurate wall-clock countdown loop
  useEffect(() => {
    if (!isRunning || endTimestampRef.current === null) return;

    const tick = () => {
      if (endTimestampRef.current === null) return;
      const diffMs = endTimestampRef.current - Date.now();
      if (diffMs <= 0) {
        endTimestampRef.current = null;
        setRemainingSeconds(0);
        setIsRunning(false);
        triggerFinishAlarmAndNotification();
      } else {
        setRemainingSeconds(Math.ceil(diffMs / 1000));
      }
    };

    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [isRunning, triggerFinishAlarmAndNotification]);

  // Update browser tab title while running or finished
  useEffect(() => {
    if (typeof document === "undefined") return;
    if (isFinished) {
      document.title = `⏰ 0:00 — Time's up! | ${SITE_CONFIG.metaTitle}`;
    } else if (isRunning) {
      document.title = `${formatTimerDisplay(remainingSeconds)} · ${SITE_CONFIG.metaTitle}`;
    } else {
      document.title = SITE_CONFIG.metaTitle;
    }
  }, [isFinished, isRunning, remainingSeconds]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (alarmIntervalRef.current !== null) {
        window.clearInterval(alarmIntervalRef.current);
      }
      if (audioCtxRef.current) {
        void audioCtxRef.current.close();
      }
    };
  }, []);

  const startOrPause = useCallback(() => {
    // Unlock Web Audio context on user gesture so alarm plays reliably at 0:00
    ensureAudioContext();

    if (isRunning) {
      if (endTimestampRef.current !== null) {
        const diffMs = Math.max(0, endTimestampRef.current - Date.now());
        setRemainingSeconds(Math.ceil(diffMs / 1000));
      }
      endTimestampRef.current = null;
      setIsRunning(false);
      return;
    }

    stopAlarm();
    setIsFinished(false);

    // Politely request native notification permission on Start if not decided yet
    if (
      typeof window !== "undefined" &&
      "Notification" in window &&
      Notification.permission === "default"
    ) {
      void Notification.requestPermission().catch(() => {});
    }

    const startFrom =
      remainingSeconds <= 0 ? durationSeconds : remainingSeconds;
    setRemainingSeconds(startFrom);
    endTimestampRef.current = Date.now() + startFrom * 1000;
    setIsRunning(true);
  }, [
    durationSeconds,
    ensureAudioContext,
    isRunning,
    remainingSeconds,
    stopAlarm,
  ]);

  const reset = useCallback(() => {
    stopAlarm();
    endTimestampRef.current = null;
    setIsRunning(false);
    setIsFinished(false);
    setRemainingSeconds(durationSeconds);
  }, [durationSeconds, stopAlarm]);

  const setDuration = useCallback(
    (minutes: number, seconds: number) => {
      const clampedMin = Math.max(0, Math.min(59, Math.floor(minutes)));
      const clampedSec = Math.max(0, Math.min(59, Math.floor(seconds)));
      const total = Math.max(
        1,
        Math.min(MAX_TIMER_SECONDS, clampedMin * 60 + clampedSec)
      );

      stopAlarm();
      endTimestampRef.current = null;
      setIsRunning(false);
      setIsFinished(false);
      setDurationSeconds(total);
      setRemainingSeconds(total);

      try {
        localStorage.setItem(STORAGE_DURATION_KEY, String(total));
      } catch {
        // Ignore storage errors.
      }
    },
    [stopAlarm]
  );

  const dismissNotification = useCallback(() => {
    stopAlarm();
    setIsFinished(false);
  }, [stopAlarm]);

  const restart = useCallback(() => {
    ensureAudioContext();
    stopAlarm();
    setIsFinished(false);
    setRemainingSeconds(durationSeconds);
    endTimestampRef.current = Date.now() + durationSeconds * 1000;
    setIsRunning(true);
  }, [durationSeconds, ensureAudioContext, stopAlarm]);

  return (
    <FocusTimerContext.Provider
      value={{
        durationSeconds,
        remainingSeconds,
        isRunning,
        isFinished,
        isRinging,
        startOrPause,
        reset,
        setDuration,
        dismissNotification,
        restart,
      }}
    >
      {children}
    </FocusTimerContext.Provider>
  );
}

export function useFocusTimer() {
  const context = useContext(FocusTimerContext);
  if (!context) {
    throw new Error("useFocusTimer must be used within FocusTimerProvider");
  }
  return context;
}
