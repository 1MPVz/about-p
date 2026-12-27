"use client";

import { useState } from "react";
import { useFocusPlayer } from "./FocusPlayerContext";
import { PixelFocusScene } from "./PixelFocusScene";
import { FocusMusicModal } from "./FocusMusicModal";

export function FocusSection() {
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const {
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
  } = useFocusPlayer();

  return (
    <>
      <PixelFocusScene
        trackTitle={displayTitle}
        isPlaying={isPlaying}
        isBuffering={isBuffering}
        onMonitorClick={() => setIsPickerOpen(true)}
      />

      <FocusMusicModal
        isOpen={isPickerOpen}
        onClose={() => setIsPickerOpen(false)}
        currentTrack={currentTrack}
        displayTitle={displayTitle}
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
        onSubmitCustomUrl={playCustomInput}
        onSelectLocalFile={playLocalFile}
        onRemoveCustomTrack={removeCustomTrack}
      />
    </>
  );
}
