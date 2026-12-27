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
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const STORAGE_TRACK_KEY = "about-p-focus-track-v3";
const STORAGE_CUSTOM_KEY = "about-p-focus-custom-tracks-v2";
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

function isDirectHttpUrl(rawInput: string): string | null {
  const input = rawInput.trim();
  if (!/^https?:\/\//i.test(input)) return null;
  try {
    const parsed = new URL(input);
    return parsed.href;
  } catch {
    return null;
  }
}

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
      // Fall back to next endpoint or YouTube player metadata.
    }
  }

  return null;
}

async function fetchLiveRadioTrackTitle(
  track: FocusTrack
): Promise<string | null> {
  try {
    if (track.plazaLive) {
      const res = await fetch("https://api.plaza.one/status");
      if (!res.ok) return null;
      const data = (await res.json()) as {
        song?: { artist?: string; title?: string };
      };
      if (data.song?.title) {
        return data.song.artist
          ? `${data.song.artist} — ${data.song.title}`
          : data.song.title;
      }
    }
  } catch {
    // Keep station default title if metadata fetch fails.
  }

  return null;
}

interface FocusPlayerContextValue {
  currentTrack: FocusTrack;
  displayTitle: string;
  customTracks: FocusTrack[];
  isPlaying: boolean;
  isBuffering: boolean;
  volume: number;
  isMuted: boolean;
  error: string | null;
  selectTrack: (track: FocusTrack, autoPlay?: boolean) => void;
  playCustomInput: (input: string) => Promise<{ ok: boolean; error?: string }>;
  playLocalFile: (file: File) => void;
  removeCustomTrack: (id: string) => void;
  togglePlay: () => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
}

const FocusPlayerContext = createContext<FocusPlayerContextValue | null>(null);

export function FocusPlayerProvider({ children }: { children: ReactNode }) {
  const [currentTrack, setCurrentTrack] = useState<FocusTrack>(DEFAULT_TRACK);
  const [liveSongTitle, setLiveSongTitle] = useState<string | null>(null);
  const [customTracks, setCustomTracks] = useState<FocusTrack[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [volume, setVolumeState] = useState(60);
  const [isMuted, setIsMuted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Engine 1: Native HTML5 <audio> (100% ad-free radio streams, direct audio URLs, local files)
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const playRequestIdRef = useRef(0);

  // Engine 2: Lazy-loaded YouTube IFrame Player (only initialized if user explicitly picks a YouTube link)
  const ytHostRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YTPlayer | null>(null);
  const ytReadyRef = useRef(false);
  const pendingYtRef = useRef<{ videoId: string; autoPlay: boolean } | null>(
    null
  );

  const currentTrackRef = useRef<FocusTrack>(DEFAULT_TRACK);
  const volumeRef = useRef(60);
  const isMutedRef = useRef(false);

  useEffect(() => {
    currentTrackRef.current = currentTrack;
  }, [currentTrack]);

  useEffect(() => {
    volumeRef.current = volume;
  }, [volume]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  const persistCurrentTrack = useCallback((track: FocusTrack) => {
    if (track.source === "file") return; // Blob URLs do not survive page reloads
    try {
      localStorage.setItem(STORAGE_TRACK_KEY, JSON.stringify(track));
    } catch {
      // Ignore storage errors.
    }
  }, []);

  const persistCustomTracks = useCallback((tracks: FocusTrack[]) => {
    try {
      const persistable = tracks.filter((t) => t.source !== "file");
      localStorage.setItem(STORAGE_CUSTOM_KEY, JSON.stringify(persistable));
    } catch {
      // Ignore storage errors.
    }
  }, []);

  // Hydrate persisted track, custom tracks, and volume on mount.
  useEffect(() => {
    try {
      const savedTrackRaw = localStorage.getItem(STORAGE_TRACK_KEY);
      if (savedTrackRaw) {
        const parsed = JSON.parse(savedTrackRaw) as FocusTrack;
        if (parsed?.source && parsed?.title) {
          setCurrentTrack(parsed);
          currentTrackRef.current = parsed;
        }
      }

      const savedCustomRaw = localStorage.getItem(STORAGE_CUSTOM_KEY);
      if (savedCustomRaw) {
        const parsedCustom = JSON.parse(savedCustomRaw) as FocusTrack[];
        if (Array.isArray(parsedCustom)) {
          setCustomTracks(
            parsedCustom.filter((item) => item?.source && item?.title)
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
      // Ignore storage errors.
    }
  }, []);

  // Initialize native HTML5 Audio element once.
  useEffect(() => {
    const audio = new Audio();
    audio.preload = "none";
    audio.volume = volumeRef.current / 100;
    audioRef.current = audio;

    const onPlaying = () => {
      if (currentTrackRef.current.source === "youtube") return;
      setIsPlaying(true);
      setIsBuffering(false);
      setError(null);
    };

    const onPause = () => {
      if (currentTrackRef.current.source === "youtube") return;
      setIsPlaying(false);
      setIsBuffering(false);
    };

    const onWaiting = () => {
      if (currentTrackRef.current.source === "youtube") return;
      setIsBuffering(true);
    };

    const onError = () => {
      if (currentTrackRef.current.source === "youtube") return;
      if (!audio.src) return;
      setIsPlaying(false);
      setIsBuffering(false);
      setError(
        "Could not load this audio stream. Try another station or audio file."
      );
    };

    audio.addEventListener("playing", onPlaying);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("waiting", onWaiting);
    audio.addEventListener("error", onError);

    return () => {
      audio.removeEventListener("playing", onPlaying);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("waiting", onWaiting);
      audio.removeEventListener("error", onError);
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      audioRef.current = null;
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, []);

  // Poll live currently-playing song title for supported ad-free radio stations.
  useEffect(() => {
    setLiveSongTitle(null);
    if (currentTrack.source !== "stream" || !currentTrack.plazaLive) {
      return;
    }

    let cancelled = false;

    const refreshTitle = async () => {
      const next = await fetchLiveRadioTrackTitle(currentTrack);
      if (!cancelled && next) {
        setLiveSongTitle(next);
      }
    };

    refreshTitle();
    const timer = window.setInterval(refreshTitle, 25000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [currentTrack]);

  const syncTitleFromYouTubePlayer = useCallback(
    (player: YTPlayer) => {
      try {
        const data = player.getVideoData?.();
        if (!data?.title || !data?.video_id) return;

        setCurrentTrack((prev) => {
          if (prev.source !== "youtube" || prev.videoId !== data.video_id) {
            return prev;
          }
          if (prev.title !== `YouTube (${prev.videoId})`) return prev;

          const updated: FocusTrack = {
            ...prev,
            title: data.title || prev.title,
            channel: data.author || prev.channel,
          };
          persistCurrentTrack(updated);
          return updated;
        });
      } catch {
        // Ignore if unavailable.
      }
    },
    [persistCurrentTrack]
  );

  const ensureYouTubePlayer = useCallback(
    (videoId: string, autoPlay: boolean) => {
      if (typeof window === "undefined") return;

      if (ytPlayerRef.current && ytReadyRef.current) {
        ytPlayerRef.current.setVolume(isMutedRef.current ? 0 : volumeRef.current);
        if (autoPlay) {
          setIsBuffering(true);
          ytPlayerRef.current.loadVideoById(videoId);
        } else {
          ytPlayerRef.current.cueVideoById(videoId);
        }
        return;
      }

      pendingYtRef.current = { videoId, autoPlay };
      if (autoPlay) setIsBuffering(true);

      const createPlayer = () => {
        if (!ytHostRef.current || !window.YT?.Player || ytPlayerRef.current) {
          return;
        }

        const mountNode = document.createElement("div");
        ytHostRef.current.innerHTML = "";
        ytHostRef.current.appendChild(mountNode);

        const initialId = pendingYtRef.current?.videoId ?? videoId;

        ytPlayerRef.current = new window.YT.Player(mountNode, {
          height: "1",
          width: "1",
          videoId: initialId,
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
              ytReadyRef.current = true;
              const player = event.target;
              player.setVolume(volumeRef.current);
              if (isMutedRef.current) player.mute();

              const pending = pendingYtRef.current;
              pendingYtRef.current = null;
              if (pending && currentTrackRef.current.source === "youtube") {
                if (pending.autoPlay) {
                  player.loadVideoById(pending.videoId);
                } else {
                  player.cueVideoById(pending.videoId);
                }
              }
            },
            onStateChange: (event) => {
              if (currentTrackRef.current.source !== "youtube") return;
              const state = event.data;
              if (state === 1) {
                setIsPlaying(true);
                setIsBuffering(false);
                setError(null);
                syncTitleFromYouTubePlayer(event.target);
              } else if (state === 2 || state === 5 || state === -1) {
                setIsPlaying(false);
                setIsBuffering(false);
              } else if (state === 3) {
                setIsBuffering(true);
                syncTitleFromYouTubePlayer(event.target);
              } else if (state === 0) {
                event.target.playVideo();
              }
            },
            onError: (event) => {
              if (currentTrackRef.current.source !== "youtube") return;
              setIsPlaying(false);
              setIsBuffering(false);
              if (event.data === 101 || event.data === 150) {
                setError(
                  "This YouTube video disables embedding. Try an ad-free radio stream or another link."
                );
              } else {
                setError("Could not play this YouTube video.");
              }
            },
          },
        });
      };

      if (window.YT?.Player) {
        createPlayer();
      } else {
        const prevCallback = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => {
          prevCallback?.();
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
    },
    [syncTitleFromYouTubePlayer]
  );

  // Clean up YouTube player on provider unmount.
  useEffect(() => {
    return () => {
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          // Ignore destroy errors.
        }
        ytPlayerRef.current = null;
        ytReadyRef.current = false;
      }
    };
  }, []);

  const stopAudioElement = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
  }, []);

  const pauseYouTubePlayer = useCallback(() => {
    try {
      ytPlayerRef.current?.pauseVideo();
    } catch {
      // Ignore if not ready.
    }
  }, []);

  const startHtmlAudio = useCallback(async (track: FocusTrack) => {
    const audio = audioRef.current;
    if (!audio || !track.streamUrl) return;

    const requestId = ++playRequestIdRef.current;
    setIsBuffering(true);
    setError(null);

    audio.loop = track.source === "file";
    audio.muted = isMutedRef.current;
    audio.volume = volumeRef.current / 100;

    if (audio.src !== track.streamUrl) {
      audio.src = track.streamUrl;
    }

    try {
      await audio.play();
    } catch (err) {
      if (requestId !== playRequestIdRef.current) return;
      if (err instanceof DOMException && err.name === "AbortError") return;
      setIsPlaying(false);
      setIsBuffering(false);
      setError("Playback blocked or stream unavailable. Click Play to retry.");
    }
  }, []);

  const selectTrack = useCallback(
    (track: FocusTrack, autoPlay = true) => {
      setError(null);
      setCurrentTrack(track);
      currentTrackRef.current = track;
      persistCurrentTrack(track);

      if (track.source === "youtube" && track.videoId) {
        stopAudioElement();
        ensureYouTubePlayer(track.videoId, autoPlay);
      } else {
        pauseYouTubePlayer();
        if (autoPlay) {
          void startHtmlAudio(track);
        } else {
          stopAudioElement();
          setIsPlaying(false);
          setIsBuffering(false);
        }
      }
    },
    [
      ensureYouTubePlayer,
      pauseYouTubePlayer,
      persistCurrentTrack,
      startHtmlAudio,
      stopAudioElement,
    ]
  );

  const playLocalFile = useCallback(
    (file: File) => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
      const objectUrl = URL.createObjectURL(file);
      objectUrlRef.current = objectUrl;

      const cleanTitle = file.name.replace(/\.[^/.]+$/, "");
      const localTrack: FocusTrack = {
        id: `local-${Date.now()}`,
        source: "file",
        streamUrl: objectUrl,
        title: cleanTitle || file.name,
        channel: "Local File (Loops)",
        tag: "ad-free",
      };

      selectTrack(localTrack, true);
    },
    [selectTrack]
  );

  const playCustomInput = useCallback(
    async (rawInput: string): Promise<{ ok: boolean; error?: string }> => {
      const trimmed = rawInput.trim();
      if (!trimmed) {
        return { ok: false, error: "Paste a direct audio stream URL or YouTube link." };
      }

      // 1. Check if it's a YouTube URL or 11-char ID
      const videoId = extractYouTubeVideoId(trimmed);
      if (videoId) {
        const existingCustom = customTracks.find(
          (item) => item.source === "youtube" && item.videoId === videoId
        );
        if (existingCustom) {
          selectTrack(existingCustom, true);
          return { ok: true };
        }

        const meta = await fetchYouTubeMetadata(videoId);
        const ytTrack: FocusTrack = {
          id: `yt-${videoId}`,
          source: "youtube",
          videoId,
          title: meta?.title ?? `YouTube (${videoId})`,
          channel: meta?.channel ?? "YouTube",
          tag: "youtube",
        };

        setCustomTracks((prev) => {
          const next = [
            ytTrack,
            ...prev.filter((t) => t.id !== ytTrack.id),
          ].slice(0, 8);
          persistCustomTracks(next);
          return next;
        });

        selectTrack(ytTrack, true);
        return { ok: true };
      }

      // 2. Otherwise treat as an ad-free direct audio stream URL (MP3/AAC/OGG/Icecast)
      const directUrl = isDirectHttpUrl(trimmed);
      if (directUrl) {
        const urlObj = new URL(directUrl);
        const pathTail =
          urlObj.pathname.split("/").filter(Boolean).pop() ?? urlObj.hostname;
        const cleanName = decodeURIComponent(pathTail).replace(/\.[^/.]+$/, "");

        const streamTrack: FocusTrack = {
          id: `stream-${Date.now()}`,
          source: "stream",
          streamUrl: directUrl,
          title: cleanName || urlObj.hostname,
          channel: urlObj.hostname.replace(/^www\./, ""),
          tag: "ad-free",
        };

        setCustomTracks((prev) => {
          const next = [
            streamTrack,
            ...prev.filter((t) => t.streamUrl !== directUrl),
          ].slice(0, 8);
          persistCustomTracks(next);
          return next;
        });

        selectTrack(streamTrack, true);
        return { ok: true };
      }

      return {
        ok: false,
        error:
          "Enter a direct audio URL (https://...mp3/stream) or a valid YouTube link.",
      };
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
    const track = currentTrackRef.current;

    if (track.source === "youtube" && track.videoId) {
      if (!ytPlayerRef.current || !ytReadyRef.current) {
        ensureYouTubePlayer(track.videoId, true);
        return;
      }
      if (isPlaying) {
        ytPlayerRef.current.pauseVideo();
      } else {
        setIsBuffering(true);
        ytPlayerRef.current.playVideo();
      }
      return;
    }

    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
    } else {
      void startHtmlAudio(track);
    }
  }, [ensureYouTubePlayer, isPlaying, startHtmlAudio]);

  const setVolume = useCallback(
    (nextVol: number) => {
      const clamped = Math.max(0, Math.min(100, Math.round(nextVol)));
      setVolumeState(clamped);
      volumeRef.current = clamped;
      try {
        localStorage.setItem(STORAGE_VOLUME_KEY, String(clamped));
      } catch {
        // Ignore storage errors.
      }

      if (audioRef.current) {
        audioRef.current.volume = clamped / 100;
        if (clamped > 0 && isMuted) {
          audioRef.current.muted = false;
        }
      }

      if (ytPlayerRef.current && ytReadyRef.current) {
        ytPlayerRef.current.setVolume(clamped);
        if (clamped > 0 && isMuted) {
          ytPlayerRef.current.unMute();
        }
      }

      if (clamped > 0 && isMuted) {
        setIsMuted(false);
        isMutedRef.current = false;
      }
    },
    [isMuted]
  );

  const toggleMute = useCallback(() => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    isMutedRef.current = nextMuted;

    if (audioRef.current) {
      audioRef.current.muted = nextMuted;
    }

    if (ytPlayerRef.current && ytReadyRef.current) {
      if (nextMuted) {
        ytPlayerRef.current.mute();
      } else {
        ytPlayerRef.current.unMute();
        ytPlayerRef.current.setVolume(volumeRef.current);
      }
    }
  }, [isMuted]);

  const displayTitle = liveSongTitle
    ? `${liveSongTitle} · ${currentTrack.channel}`
    : currentTrack.title;

  return (
    <FocusPlayerContext.Provider
      value={{
        currentTrack,
        displayTitle,
        customTracks,
        isPlaying,
        isBuffering,
        volume,
        isMuted,
        error,
        selectTrack,
        playCustomInput,
        playLocalFile,
        removeCustomTrack,
        togglePlay,
        setVolume,
        toggleMute,
      }}
    >
      {children}
      {/* Hidden YouTube player host (only initialized if a user manually loads a YouTube URL) */}
      <div
        ref={ytHostRef}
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
