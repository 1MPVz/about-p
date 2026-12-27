"use client";

import { useState } from "react";
import { useFocusPlayer } from "./FocusPlayerContext";
import { PixelFocusScene } from "./PixelFocusScene";
import { FocusMusicModal } from "./FocusMusicModal";

export function FocusSection() {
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
    <>
      <PixelFocusScene
        trackTitle={currentTrack.title}
        isPlaying={isPlaying}
        isBuffering={isBuffering}
        onMonitorClick={() => setIsPickerOpen(true)}
      />

      <FocusMusicModal
        isOpen={isPickerOpen}
        onClose={() => setIsPickerOpen(false)}
        currentTrack={currentTrack}
        customTracks={customTracks}
        isPlaying={isPlaying}
        isBuffering={isBuffering}
        volume={volume}
        isMuted={isMuted}
        playerError={error}
        onTogglePlay={togglePlay}
        onVolumeChange={setVolume}
        onToggleMute={toggleMute}
        onSelectTrack={(track) => selectTrack(track, true)}
        onSubmitCustomUrl={playCustomUrl}
        onRemoveCustomTrack={removeCustomTrack}
      />
    </>
  );
}
