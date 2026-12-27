"use client";

import { useState } from "react";
import { useFocusPlayer } from "./FocusPlayerContext";
import { formatTimerDisplay, useFocusTimer } from "./FocusTimerContext";
import { PixelFocusScene } from "./PixelFocusScene";
import { FocusMusicModal } from "./FocusMusicModal";
import { FocusTimerModal } from "./FocusTimerModal";

export function FocusSection() {
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isTimerModalOpen, setIsTimerModalOpen] = useState(false);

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

  const {
    durationSeconds,
    remainingSeconds,
    isRunning,
    isFinished,
    isRinging,
    startOrPause,
    reset,
    setDuration,
  } = useFocusTimer();

  return (
    <>
      <PixelFocusScene
        trackTitle={displayTitle}
        isPlaying={isPlaying}
        isBuffering={isBuffering}
        onMonitorClick={() => setIsPickerOpen(true)}
        timerDisplay={formatTimerDisplay(remainingSeconds)}
        isTimerRunning={isRunning}
        isTimerFinished={isFinished}
        isTimerRinging={isRinging}
        onTimerToggle={startOrPause}
        onTimerReset={reset}
        onTimerSetClick={() => setIsTimerModalOpen(true)}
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

      <FocusTimerModal
        isOpen={isTimerModalOpen}
        onClose={() => setIsTimerModalOpen(false)}
        currentDurationSeconds={durationSeconds}
        onSaveDuration={setDuration}
      />
    </>
  );
}
