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
import { FOCUS_CONTENT, type FocusTrack } from "@/data/content";

interface YTPlayer {
  loadVideoById: (videoId: string) => void;
  cueVideoById: (videoId: string) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  setVolume: (volume: number) => void;
  mute: () => void;
  unMute: () => void;
  getVideoData?: () => { title?: string; author?: string; video_id?: string };
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    element: HTMLElement | string,
    options: {
      height?: string | number;
      width?: string | number;
      videoId?: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: { target: YTPlayer }) => void;
        onStateChange?: (event: { data: number; target: YTPlayer }) => void;
        onError?: (event: { data: number }) => void;
      };
    }
  ) => YTPlayer;
  PlayerState?: {
    UNSTARTED: number;
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
    CUED: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const STORAGE_TRACK_KEY = "about-p-focus-track";
const STORAGE_CUSTOM_KEY = "about-p-focus-custom-tracks";
const STORAGE_VOLUME_KEY = "about-p-focus-volume";

const DEFAULT_TRACK: FocusTrack =
  FOCUS_CONTENT.presets.find(
    (track) => track.id === FOCUS_CONTENT.defaultTrackId
  ) ?? FOCUS_CONTENT.presets[0];

/**
 * Extracts an 11-character YouTube video ID from any standard YouTube URL or raw ID.
 */
export function extractYouTubeVideoId(rawInput: string): string | null {
  const input = rawInput.trim();
  if (!input) return null;

  if (/^[a-zA-Z0-9_-]{11}$/.test(input)) {
    return input;
  }

  try {
    const normalized = /^https?:\/\//i.test(input) ? input : `https://${input}`;
    const url = new URL(normalized);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();

    if (host === "youtu.be") {
      const id = url.pathname.split("/").filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }

    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "music.youtube.com" ||
      host === "youtube-nocookie.com"
    ) {
      const vParam = url.searchParams.get("v");
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
        return vParam;
      }

      const parts = url.pathname.split("/").filter(Boolean);
      if (
        parts.length >= 2 &&
        ["embed", "live", "shorts", "v"].includes(parts[0]) &&
        /^[a-zA-Z0-9_-]{11}$/.test(parts[1])
      ) {
        return parts[1];
      }
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * Fetches free public metadata for a YouTube video via oEmbed (with CORS-friendly fallback).
 */
async function fetchYouTubeMetadata(
  videoId: string
): Promise<{ title: string; channel: string } | null> {
  const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;
  const endpoints = [
    `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`,
    `https://noembed.com/embed?url=${encodeURIComponent(watchUrl)}`,
  ];

  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint);
      if (!response.ok) continue;
      const data = (await response.json()) as {
        title?: string;
        author_name?: string;
        error?: string;
      };
      if (data.title && !data.error) {
        return {
          title: data.title,
          channel: data.author_name || "YouTube",
        };
      }
    } catch {
      // Try next endpoint or fall back to YouTube IFrame API metadata.
    }
  }

  return null;
}

interface FocusPlayerContextValue {
  currentTrack: FocusTrack;
  customTracks: FocusTrack[];
  isPlaying: boolean;
  isBuffering: boolean;
  isReady: boolean;
  volume: number;
  isMuted: boolean;
  error: string | null;
  selectTrack: (track: FocusTrack, autoPlay?: boolean) => void;
  playCustomUrl: (input: string) => Promise<{ ok: boolean; error?: string }>;
  removeCustomTrack: (id: string) => void;
  togglePlay: () => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
}

const FocusPlayerContext = createContext<FocusPlayerContextValue | null>(null);

export function FocusPlayerProvider({ children }: { children: ReactNode }) {
  const [currentTrack, setCurrentTrack] = useState<FocusTrack>(DEFAULT_TRACK);
  const [customTracks, setCustomTracks] = useState<FocusTrack[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [volume, setVolumeState] = useState(60);
  const [isMuted, setIsMuted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const pendingActionRef = useRef<{
    videoId: string;
    autoPlay: boolean;
  } | null>(null);
  const currentTrackRef = useRef<FocusTrack>(DEFAULT_TRACK);
  const volumeRef = useRef(60);

  useEffect(() => {
    currentTrackRef.current = currentTrack;
  }, [currentTrack]);

  useEffect(() => {
    volumeRef.current = volume;
  }, [volume]);

  // Hydrate persisted track, custom tracks, and volume on mount.
  useEffect(() => {
    try {
      const savedTrackRaw = localStorage.getItem(STORAGE_TRACK_KEY);
      if (savedTrackRaw) {
        const parsed = JSON.parse(savedTrackRaw) as FocusTrack;
        if (parsed?.videoId && parsed?.title) {
          setCurrentTrack(parsed);
          currentTrackRef.current = parsed;
        }
      }

      const savedCustomRaw = localStorage.getItem(STORAGE_CUSTOM_KEY);
      if (savedCustomRaw) {
        const parsedCustom = JSON.parse(savedCustomRaw) as FocusTrack[];
        if (Array.isArray(parsedCustom)) {
          setCustomTracks(
            parsedCustom.filter((item) => item?.videoId && item?.title)
          );
        }
      }

      const savedVolRaw = localStorage.getItem(STORAGE_VOLUME_KEY);
      if (savedVolRaw !== null) {
        const parsedVol = Number(savedVolRaw);
        if (!Number.isNaN(parsedVol) && parsedVol >= 0 && parsedVol <= 100) {
          setVolumeState(parsedVol);
          volumeRef.current = parsedVol;
        }
      }
    } catch {
      // Ignore storage errors in restricted browsing modes.
    }
  }, []);

  const persistCurrentTrack = useCallback((track: FocusTrack) => {
    try {
      localStorage.setItem(STORAGE_TRACK_KEY, JSON.stringify(track));
    } catch {
      // Ignore storage errors.
    }
  }, []);

  const persistCustomTracks = useCallback((tracks: FocusTrack[]) => {
    try {
      localStorage.setItem(STORAGE_CUSTOM_KEY, JSON.stringify(tracks));
    } catch {
      // Ignore storage errors.
    }
  }, []);

  const syncTitleFromPlayer = useCallback(
    (player: YTPlayer) => {
      try {
        const data = player.getVideoData?.();
        if (!data?.title || !data?.video_id) return;

        setCurrentTrack((prev) => {
          if (prev.videoId !== data.video_id) return prev;
          const isFallbackTitle =
            prev.title === `YouTube (${prev.videoId})` ||
            prev.title === "Loading track...";
          if (!isFallbackTitle) return prev;

          const updated: FocusTrack = {
            ...prev,
            title: data.title || prev.title,
            channel: data.author || prev.channel,
          };
          persistCurrentTrack(updated);
          return updated;
        });

        setCustomTracks((prev) => {
          let changed = false;
          const next = prev.map((item) => {
            if (
              item.videoId === data.video_id &&
              (item.title === `YouTube (${item.videoId})` ||
                item.title === "Loading track...")
            ) {
              changed = true;
              return {
                ...item,
                title: data.title || item.title,
                channel: data.author || item.channel,
              };
            }
            return item;
          });
          if (changed) {
            persistCustomTracks(next);
          }
          return changed ? next : prev;
        });
      } catch {
        // Ignore if getVideoData is unavailable.
      }
    },
    [persistCurrentTrack, persistCustomTracks]
  );

  // Initialize YouTube IFrame Player API once.
  useEffect(() => {
    if (typeof window === "undefined") return;
    let isCancelled = false;

    const createPlayer = () => {
      if (isCancelled || !hostRef.current || !window.YT?.Player) return;
      if (playerRef.current) return;

      const mountNode = document.createElement("div");
      hostRef.current.innerHTML = "";
      hostRef.current.appendChild(mountNode);

      const initialVideoId = currentTrackRef.current.videoId;

      playerRef.current = new window.YT.Player(mountNode, {
        height: "1",
        width: "1",
        videoId: initialVideoId,
        playerVars: {
          autoplay: 0,
          controls: 0,
          disablekb: 1,
          fs: 0,
          iv_load_policy: 3,
          modestbranding: 1,
          playsinline: 1,
          rel: 0,
          origin: window.location.origin,
        },
        events: {
          onReady: (event) => {
            if (isCancelled) return;
            const player = event.target;
            player.setVolume(volumeRef.current);
            setIsReady(true);

            const pending = pendingActionRef.current;
            if (pending) {
              pendingActionRef.current = null;
              if (pending.autoPlay) {
                player.loadVideoById(pending.videoId);
              } else {
                player.cueVideoById(pending.videoId);
              }
            }
          },
          onStateChange: (event) => {
            if (isCancelled) return;
            const state = event.data;
            // YouTube PlayerState codes: -1 unstarted, 0 ended, 1 playing, 2 paused, 3 buffering, 5 cued
            if (state === 1) {
              setIsPlaying(true);
              setIsBuffering(false);
              setError(null);
              syncTitleFromPlayer(event.target);
            } else if (state === 2 || state === 5 || state === -1) {
              setIsPlaying(false);
              setIsBuffering(false);
            } else if (state === 3) {
              setIsBuffering(true);
              syncTitleFromPlayer(event.target);
            } else if (state === 0) {
              // Automatically loop regular YouTube videos so study sessions stay continuous.
              event.target.playVideo();
            }
          },
          onError: (event) => {
            if (isCancelled) return;
            setIsPlaying(false);
            setIsBuffering(false);
            if (event.data === 101 || event.data === 150) {
              setError(
                "This YouTube video disables embedding. Try another track or stream."
              );
            } else if (event.data === 100) {
              setError("Video not found or private.");
            } else {
              setError("Could not play this video. Please try another track.");
            }
          },
        },
      });
    };

    if (window.YT?.Player) {
      createPlayer();
    } else {
      const existingCallback = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        existingCallback?.();
        createPlayer();
      };

      const existingScript = document.querySelector<HTMLScriptElement>(
        'script[src="https://www.youtube.com/iframe_api"]'
      );
      if (!existingScript) {
        const tag = document.createElement("script");
        tag.src = "https://www.youtube.com/iframe_api";
        tag.async = true;
        document.head.appendChild(tag);
      }
    }

    return () => {
      isCancelled = true;
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // Ignore destroy errors on unmount.
        }
        playerRef.current = null;
      }
    };
  }, [syncTitleFromPlayer]);

  const selectTrack = useCallback(
    (track: FocusTrack, autoPlay = true) => {
      setError(null);
      setCurrentTrack(track);
      currentTrackRef.current = track;
      persistCurrentTrack(track);

      const player = playerRef.current;
      if (player && isReady) {
        if (autoPlay) {
          setIsBuffering(true);
          player.loadVideoById(track.videoId);
        } else {
          player.cueVideoById(track.videoId);
          setIsPlaying(false);
        }
      } else {
        pendingActionRef.current = { videoId: track.videoId, autoPlay };
        if (autoPlay) {
          setIsBuffering(true);
        }
      }
    },
    [isReady, persistCurrentTrack]
  );

  const playCustomUrl = useCallback(
    async (rawInput: string): Promise<{ ok: boolean; error?: string }> => {
      const videoId = extractYouTubeVideoId(rawInput);
      if (!videoId) {
        return {
          ok: false,
          error: "Enter a valid YouTube link (watch, live, youtu.be) or 11-char ID.",
        };
      }

      // Reuse preset if it already matches.
      const existingPreset = FOCUS_CONTENT.presets.find(
        (item) => item.videoId === videoId
      );
      if (existingPreset) {
        selectTrack(existingPreset, true);
        return { ok: true };
      }

      const existingCustom = customTracks.find(
        (item) => item.videoId === videoId
      );
      if (existingCustom) {
        selectTrack(existingCustom, true);
        return { ok: true };
      }

      const meta = await fetchYouTubeMetadata(videoId);
      const newTrack: FocusTrack = {
        id: `custom-${videoId}`,
        videoId,
        title: meta?.title ?? `YouTube (${videoId})`,
        channel: meta?.channel ?? "YouTube",
        tag: "custom",
      };

      setCustomTracks((prev) => {
        const next = [newTrack, ...prev.filter((t) => t.videoId !== videoId)].slice(
          0,
          8
        );
        persistCustomTracks(next);
        return next;
      });

      selectTrack(newTrack, true);
      return { ok: true };
    },
    [customTracks, persistCustomTracks, selectTrack]
  );

  const removeCustomTrack = useCallback(
    (id: string) => {
      setCustomTracks((prev) => {
        const next = prev.filter((item) => item.id !== id);
        persistCustomTracks(next);
        return next;
      });
    },
    [persistCustomTracks]
  );

  const togglePlay = useCallback(() => {
    setError(null);
    const player = playerRef.current;
    if (!player || !isReady) {
      pendingActionRef.current = {
        videoId: currentTrackRef.current.videoId,
        autoPlay: true,
      };
      setIsBuffering(true);
      return;
    }

    if (isPlaying) {
      player.pauseVideo();
    } else {
      setIsBuffering(true);
      player.playVideo();
    }
  }, [isPlaying, isReady]);

  const setVolume = useCallback((nextVol: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(nextVol)));
    setVolumeState(clamped);
    volumeRef.current = clamped;
    try {
      localStorage.setItem(STORAGE_VOLUME_KEY, String(clamped));
    } catch {
      // Ignore storage errors.
    }

    const player = playerRef.current;
    if (player) {
      player.setVolume(clamped);
      if (clamped > 0 && isMuted) {
        player.unMute();
        setIsMuted(false);
      }
    }
  }, [isMuted]);

  const toggleMute = useCallback(() => {
    const player = playerRef.current;
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (player) {
      if (nextMuted) {
        player.mute();
      } else {
        player.unMute();
        player.setVolume(volumeRef.current);
      }
    }
  }, [isMuted]);

  return (
    <FocusPlayerContext.Provider
      value={{
        currentTrack,
        customTracks,
        isPlaying,
        isBuffering,
        isReady,
        volume,
        isMuted,
        error,
        selectTrack,
        playCustomUrl,
        removeCustomTrack,
        togglePlay,
        setVolume,
        toggleMute,
      }}
    >
      {children}
      {/* Hidden persistent YouTube player host so study music continues across tabs */}
      <div
        ref={hostRef}
        aria-hidden="true"
        className="pointer-events-none fixed -left-[9999px] -top-[9999px] h-px w-px overflow-hidden opacity-0"
      />
    </FocusPlayerContext.Provider>
  );
}

export function useFocusPlayer() {
  const context = useContext(FocusPlayerContext);
  if (!context) {
    throw new Error("useFocusPlayer must be used within FocusPlayerProvider");
  }
  return context;
}
