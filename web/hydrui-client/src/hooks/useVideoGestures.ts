import { type RefObject, useEffect, useRef, useState } from "react";

import {
  TOUCH_SLOP,
  type TouchPoint,
  createDoubleTapDetector,
  isSwipe,
} from "@/utils/gestures";

const LONG_PRESS_MS = 400;

// Height of the native controls at the bottom of a video. The browser reports
// touches on them as touches on the video itself.
const NATIVE_CONTROLS_HEIGHT = 64;

export interface ScrubState {
  time: number;
  startTime: number;
  duration: number;
}

interface VideoGestureOptions {
  navigateLeft?: (() => void) | undefined;
  navigateRight?: (() => void) | undefined;
  onDoubleTap?: (() => void) | undefined;
}

interface Gesture {
  mode: "pending" | "swipe" | "scrub" | "ignored";
  player: HTMLVideoElement;
  start: TouchPoint;
  // Where the finger was when the long press started the scrub.
  scrubX: number;
  scrubStartTime: number;
  scrubTime: number;
  wasPaused: boolean;
}

function isOnControls(target: Element, player: HTMLVideoElement, y: number) {
  if (target.closest("button, input, .player-chrome-controls-content")) {
    return true;
  }
  if (target !== player || !player.controls) return false;
  const { bottom, height } = player.getBoundingClientRect();
  return y > bottom - Math.min(NATIVE_CONTROLS_HEIGHT, height * 0.3);
}

const resume = (player: HTMLVideoElement) => {
  // The ogv.js player does not return a promise.
  Promise.resolve(player.play()).catch(() => {});
};

// Touch gestures for the video and audio players inside of the container:
// swipe to change file, hold then slide to seek, and double tap. Images have
// their own gestures in ImageViewer. Returns the seek in progress, if any.
export function useVideoGestures(
  containerRef: RefObject<HTMLElement | null>,
  options: VideoGestureOptions,
): ScrubState | null {
  const [scrub, setScrub] = useState<ScrubState | null>(null);
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let gesture: Gesture | null = null;
    let longPressTimer: ReturnType<typeof setTimeout> | undefined;
    let pausedBeforeFirstTap = false;
    let lastTouchStart = 0;
    const isDoubleTap = createDoubleTapDetector();

    const moveContent = (x: number) => {
      const content = container.firstElementChild;
      if (content instanceof HTMLElement) {
        content.style.transform = x === 0 ? "" : `translateX(${x}px)`;
      }
    };

    const seekTo = (current: Gesture, x: number) => {
      const { player } = current;
      // The width of the viewer stands for the whole video.
      const offset =
        ((x - current.scrubX) / container.clientWidth) * player.duration;
      current.scrubTime = Math.min(
        player.duration,
        Math.max(0, current.scrubStartTime + offset),
      );
      // Seeking again before the last seek is done would freeze the image.
      if (!player.seeking) player.currentTime = current.scrubTime;
      setScrub({
        time: current.scrubTime,
        startTime: current.scrubStartTime,
        duration: player.duration,
      });
    };

    const startScrub = () => {
      if (gesture?.mode !== "pending") return;
      const { player } = gesture;
      if (!Number.isFinite(player.duration) || player.duration <= 0) return;
      gesture.mode = "scrub";
      gesture.wasPaused = player.paused;
      gesture.scrubStartTime = player.currentTime;
      player.pause();
      navigator.vibrate?.(10);
      seekTo(gesture, gesture.scrubX);
    };

    const endGesture = () => {
      clearTimeout(longPressTimer);
      const ended = gesture;
      gesture = null;
      if (ended?.mode === "scrub") {
        ended.player.currentTime = ended.scrubTime;
        if (!ended.wasPaused) resume(ended.player);
        setScrub(null);
      } else if (ended?.mode === "swipe") {
        moveContent(0);
      }
      return ended;
    };

    const handleStart = (event: TouchEvent) => {
      const touch = event.touches[0];
      const target = event.target;
      // ogv.js players are not video elements, but have the same properties.
      const player = container.querySelector<HTMLVideoElement>("video, ogvjs");
      if (gesture || event.touches.length !== 1) {
        endGesture();
        return;
      }
      if (!touch || !player || !(target instanceof Element)) return;
      if (isOnControls(target, player, touch.clientY)) return;

      if (event.timeStamp - lastTouchStart > 600) {
        pausedBeforeFirstTap = player.paused;
      }
      lastTouchStart = event.timeStamp;
      gesture = {
        mode: "pending",
        player,
        start: { x: touch.clientX, y: touch.clientY, time: event.timeStamp },
        scrubX: touch.clientX,
        scrubStartTime: 0,
        scrubTime: 0,
        wasPaused: false,
      };
      longPressTimer = setTimeout(startScrub, LONG_PRESS_MS);
    };

    const handleMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (!gesture || !touch) return;
      const dx = touch.clientX - gesture.start.x;
      const dy = touch.clientY - gesture.start.y;

      if (gesture.mode === "pending") {
        if (Math.hypot(dx, dy) <= TOUCH_SLOP) {
          gesture.scrubX = touch.clientX;
          return;
        }
        clearTimeout(longPressTimer);
        gesture.mode = Math.abs(dx) > Math.abs(dy) ? "swipe" : "ignored";
      }
      if (gesture.mode === "ignored") return;

      if (event.cancelable) event.preventDefault();
      if (gesture.mode === "scrub") {
        seekTo(gesture, touch.clientX);
      } else {
        const { navigateLeft, navigateRight } = optionsRef.current;
        const canNavigate = dx > 0 ? navigateLeft : navigateRight;
        moveContent(canNavigate ? dx : dx / 5);
      }
    };

    const finishSwipe = (ended: Gesture, end: TouchPoint) => {
      const dx = end.x - ended.start.x;
      if (!isSwipe(dx, container.clientWidth, end.time - ended.start.time)) {
        return;
      }
      const { navigateLeft, navigateRight } = optionsRef.current;
      (dx > 0 ? navigateLeft : navigateRight)?.();
    };

    const finishDoubleTap = (player: HTMLVideoElement, event: TouchEvent) => {
      const { onDoubleTap } = optionsRef.current;
      const onPlayer =
        event.target instanceof Node && player.contains(event.target);
      if (!onDoubleTap || !onPlayer) return;
      event.preventDefault();
      // The first tap may have played or paused the video.
      if (player.paused !== pausedBeforeFirstTap) {
        if (pausedBeforeFirstTap) player.pause();
        else resume(player);
      }
      onDoubleTap();
    };

    const handleEnd = (event: TouchEvent) => {
      const touch = event.changedTouches[0];
      const ended = endGesture();
      if (!ended || !touch) return;
      const end = {
        x: touch.clientX,
        y: touch.clientY,
        time: event.timeStamp,
      };
      const doubleTap = isDoubleTap(ended.start, end);

      if (ended.mode === "pending") {
        if (doubleTap) finishDoubleTap(ended.player, event);
      } else if (ended.mode !== "ignored") {
        // Without this, the browser would also send a click.
        if (event.cancelable) event.preventDefault();
        if (ended.mode === "swipe") finishSwipe(ended, end);
      }
    };

    // A long press opens the menu of the browser for the video.
    const handleContextMenu = (event: Event) => {
      if (gesture) event.preventDefault();
    };

    container.addEventListener("touchstart", handleStart, { passive: true });
    container.addEventListener("touchmove", handleMove, { passive: false });
    container.addEventListener("touchend", handleEnd, { passive: false });
    container.addEventListener("touchcancel", endGesture);
    container.addEventListener("contextmenu", handleContextMenu);
    return () => {
      endGesture();
      container.removeEventListener("touchstart", handleStart);
      container.removeEventListener("touchmove", handleMove);
      container.removeEventListener("touchend", handleEnd);
      container.removeEventListener("touchcancel", endGesture);
      container.removeEventListener("contextmenu", handleContextMenu);
    };
  }, [containerRef]);

  return scrub;
}
