import {
  Maximize2Icon,
  Minimize2Icon,
  PauseIcon,
  PlayIcon,
  Volume2Icon,
  VolumeXIcon,
} from "lucide-react";
import React, { useCallback, useEffect, useRef, useState } from "react";

import { StreamFile } from "./StreamFile";

const canFullscreen = () => document.fullscreenEnabled === true;

// An iPhone only has full screen for a video, with the native controls.
const hasNativeFullscreen = (player: HTMLVideoElement) =>
  typeof player.webkitEnterFullscreen === "function";

interface PlayerChrome {
  player: HTMLVideoElement;
}

const formatTime = (time: number) => {
  const mins = Math.floor(time / 60);
  const secs = Math.floor(time % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
};

// A focused slider would keep the arrow keys from reaching the file viewer.
const releaseFocus = (e: React.PointerEvent<HTMLInputElement>) =>
  e.currentTarget.blur();

export const PlayerChrome: React.FC<PlayerChrome> = ({ player }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<HTMLDivElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const seekingTime = useRef(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(false);

  const areControlsVisible = showControls || !isPlaying;
  // Whether the controls were visible when the press started.
  const pressedWithControls = useRef(true);

  const played = duration > 0 ? currentTime / duration : 0;

  // Idle timer for player controls
  const idleTimer = useRef<number | null>(null);
  const resetIdleTimer = useCallback(() => {
    setShowControls(true);
    if (idleTimer.current) window.clearTimeout(idleTimer.current);

    idleTimer.current = window.setTimeout(() => {
      // Only hide if the video is actually playing
      if (!player.paused) {
        setShowControls(false);
      }
      idleTimer.current = null;
    }, 3000);
  }, [player]);
  const hideControlsSoon = useCallback(() => {
    if (showControls === false) {
      return;
    }
    if (idleTimer.current) window.clearTimeout(idleTimer.current);
    idleTimer.current = window.setTimeout(() => {
      // Only hide if the video is actually playing
      if (!player.paused) {
        setShowControls(false);
      }
      idleTimer.current = null;
    }, 500);
  }, [player, showControls]);

  // Player control logic
  const togglePlay = useCallback(
    () => (player.paused ? player.play() : player.pause()),
    [player],
  );

  const toggleFullscreen = useCallback(() => {
    if (!canFullscreen()) return;
    if (!document.fullscreenElement) {
      containerRef.current
        ?.requestFullscreen()
        .then(() => setIsFullscreen(true));
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false));
    }
  }, []);
  // Safari only allows this during a tap, so turning the phone cannot do it.
  const openFullscreen = () => {
    if (canFullscreen()) {
      toggleFullscreen();
      return;
    }
    try {
      player.webkitEnterFullscreen?.();
    } catch (error) {
      // The video is not loaded yet.
      console.warn("Failed to open the full screen:", error);
    }
  };
  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  });

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    setIsLoading(true);
    seekingTime.current = time;
    setCurrentTime(time);
    if (typeof player.fastSeek === "function") {
      player.fastSeek(time);
      Promise.resolve().then(() => player.fastSeek(time));
    } else {
      player.currentTime = time;
    }
  };

  const handleVolume = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    player.volume = val;
    player.muted = val === 0;
  };

  // Event handlers
  useEffect(() => {
    if (!player) return;

    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onPlaying = () => setIsLoading(false);
    const onWaiting = () => setIsLoading(true);
    const onTimeUpdate = () => {
      if (player.currentTime >= 0) {
        if (isPlaying && player.currentTime == seekingTime.current) {
          // Still loading.
          setIsLoading(true);
        } else {
          setIsLoading(false);
        }
        setCurrentTime(player.currentTime);
      }
      // Calculate buffered percentage
      if (
        player.buffered &&
        player.buffered.length > 0 &&
        Number.isFinite(player.duration) &&
        player.duration > 0
      ) {
        const bufferedEnd = player.buffered.end(player.buffered.length - 1);
        const bufferedFraction = Math.min(
          1,
          Math.max(0, bufferedEnd / player.duration),
        );
        setBuffered(bufferedFraction);
      }
    };
    const onDurationChange = () => setDuration(player.duration);
    const onVolumeChange = () => {
      setVolume(player.volume);
      setIsMuted(player.muted);
    };

    const onClick = () => {
      // A first tap on a touch screen only shows the controls.
      if (!pressedWithControls.current) {
        resetIdleTimer();
      } else {
        togglePlay();
      }
    };

    const onDoubleClick = () => {
      toggleFullscreen();
    };

    const onBufferChanged = (buffered: number) => {
      setBuffered(buffered);
    };

    player.addEventListener("play", onPlay);
    player.addEventListener("pause", onPause);
    player.addEventListener("playing", onPlaying);
    player.addEventListener("waiting", onWaiting);
    player.addEventListener("timeupdate", onTimeUpdate);
    player.addEventListener("durationchange", onDurationChange);
    player.addEventListener("volumechange", onVolumeChange);
    player.addEventListener("click", onClick);
    player.addEventListener("dblclick", onDoubleClick);

    let stream: StreamFile | undefined = undefined;
    if ("_stream" in player && player._stream !== undefined) {
      stream = (player as unknown as { _stream: StreamFile })._stream;
      stream.onBufferChanged = onBufferChanged;
    }

    return () => {
      if (stream) {
        stream.onBufferChanged = undefined;
      }
      player.removeEventListener("play", onPlay);
      player.removeEventListener("pause", onPause);
      player.removeEventListener("playing", onPlaying);
      player.removeEventListener("waiting", onWaiting);
      player.removeEventListener("timeupdate", onTimeUpdate);
      player.removeEventListener("durationchange", onDurationChange);
      player.removeEventListener("volumechange", onVolumeChange);
      player.removeEventListener("click", onClick);
      player.removeEventListener("dblclick", onDoubleClick);
    };
  }, [isPlaying, player, resetIdleTimer, toggleFullscreen, togglePlay]);

  // Ensure player is inserted into DOM.
  useEffect(() => {
    const playerDiv = playerRef.current;
    if (playerDiv && player) {
      playerDiv.replaceChildren(player);
    }
    return () => {
      if (playerDiv && player) {
        playerDiv.removeChild(player);
      }
    };
  }, [player]);

  return (
    <div
      ref={containerRef}
      data-viewer="player"
      className={`relative size-full overflow-hidden select-none ${!showControls ? "cursor-none" : ""}`}
      onPointerDownCapture={() => {
        pressedWithControls.current = areControlsVisible;
      }}
      onPointerMove={resetIdleTimer}
      onPointerUp={resetIdleTimer}
      onPointerLeave={(event) => {
        // A finger leaves as soon as it is lifted.
        if (event.pointerType === "mouse") hideControlsSoon();
      }}
    >
      <div
        className="block size-full [&_canvas]:block [&_canvas]:size-full [&_ogvjs]:block [&_ogvjs]:size-full [&_video]:block [&_video]:size-full"
        ref={playerRef}
      />

      {/* Loading Overlay */}
      <div
        className={`pointer-events-none absolute inset-0 z-10 bg-black/50 transition-opacity ${isLoading ? "duration-300" : "opacity-0 delay-200 duration-200 ease-in"}`}
      ></div>

      {/* Controls Overlay */}
      <div
        className={`pointer-events-none absolute inset-0 z-10 flex flex-col justify-end transition-opacity duration-300 ${areControlsVisible ? "" : "opacity-0"}`}
      >
        <div className="pointer-events-none absolute bottom-0 h-1/2 w-full bg-[linear-gradient(transparent,rgba(0,0,0,0.8))]" />

        <div
          data-player-controls
          className={`relative px-4 pb-3 ${areControlsVisible ? "pointer-events-auto" : ""}`}
        >
          {/* Progress Bar */}
          <div className="relative mb-3 h-1 pointer-coarse:mb-4 rounded-xs bg-white/20">
            <div
              className="absolute h-full rounded-xs bg-white/90"
              style={{ width: `${buffered * 100}%` }}
            />
            <div
              className="absolute h-full rounded-xs rounded-tr-none rounded-br-none bg-error pr-0.5"
              style={{ width: `${played * 100}%` }}
            />
            <input
              type="range"
              min={0}
              max={duration || 0}
              step="any"
              value={currentTime}
              onChange={handleSeek}
              onPointerUp={releaseFocus}
              className="absolute -top-1.5 left-0 h-4 w-full pointer-coarse:-top-5 pointer-coarse:h-11 cursor-pointer appearance-none bg-transparent [&::-webkit-slider-runnable-track]:h-1 [&::-webkit-slider-thumb]:-mt-1 [&::-webkit-slider-thumb]:size-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-error [&::-webkit-slider-thumb]:shadow-[0_0_4px_rgba(0,0,0,0.5)]"
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                className="size-7 pointer-coarse:size-11 pointer-coarse:p-2 text-white transition-transform duration-100 hover:scale-110"
                onClick={togglePlay}
                aria-label={isPlaying ? "Pause" : "Play"}
              >
                {isPlaying ? (
                  <PauseIcon fill="currentColor" />
                ) : (
                  <PlayIcon fill="currentColor" />
                )}
              </button>

              <div className="group flex items-center gap-2">
                <button
                  className="size-7 pointer-coarse:size-11 pointer-coarse:p-2 text-white transition-transform duration-100 hover:scale-110"
                  onClick={() => (player.muted = !isMuted)}
                  aria-label={player.muted ? "Unmute" : "Mute"}
                >
                  {isMuted || volume === 0 ? <VolumeXIcon /> : <Volume2Icon />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  onChange={handleVolume}
                  onPointerUp={releaseFocus}
                  className="w-px opacity-0 pointer-coarse:hidden transition-[width,opacity] duration-200 group-hover:w-20 group-hover:opacity-100"
                />
              </div>

              <span className="font-sans text-[13px] text-white">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
            </div>

            {(canFullscreen() || hasNativeFullscreen(player)) && (
              <button
                onClick={openFullscreen}
                className="size-7 pointer-coarse:size-11 pointer-coarse:p-2 text-white transition-transform duration-100 hover:scale-110"
                aria-label={
                  isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"
                }
              >
                {isFullscreen ? <Minimize2Icon /> : <Maximize2Icon />}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
