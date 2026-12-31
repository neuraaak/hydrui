import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useVideoGestures } from "./useVideoGestures";

describe("useVideoGestures", () => {
  const navigateLeft = vi.fn();
  const navigateRight = vi.fn();
  const onDoubleTap = vi.fn();
  let container: HTMLDivElement;
  let video: HTMLVideoElement;
  let paused: boolean;

  const touch = (type: string, x: number, time: number, y = 100) => {
    const event = new Event(type, { bubbles: true, cancelable: true });
    const point = { clientX: x, clientY: y };
    Object.defineProperties(event, {
      timeStamp: { value: time },
      touches: { value: type === "touchend" ? [] : [point] },
      changedTouches: { value: [point] },
    });
    act(() => {
      video.dispatchEvent(event);
    });
    return event;
  };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    container = document.createElement("div");
    video = document.createElement("video");
    container.append(video);
    paused = false;
    Object.defineProperty(container, "clientWidth", { value: 400 });
    Object.defineProperties(video, {
      duration: { value: 100 },
      paused: { get: () => paused },
    });
    video.play = vi.fn(async () => {
      paused = false;
    });
    video.pause = vi.fn(() => {
      paused = true;
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const render = () => {
    const ref = { current: container };
    return renderHook(() =>
      useVideoGestures(ref, { navigateLeft, navigateRight, onDoubleTap }),
    );
  };

  it("changes the file on a horizontal swipe", () => {
    render();
    touch("touchstart", 300, 0);
    touch("touchmove", 150, 100);
    expect(video.style.transform).toBe("translateX(-150px)");
    touch("touchend", 150, 200);
    expect(navigateRight).toHaveBeenCalledOnce();
    expect(video.style.transform).toBe("");

    touch("touchstart", 100, 1000);
    touch("touchmove", 250, 1100);
    touch("touchend", 250, 1200);
    expect(navigateLeft).toHaveBeenCalledOnce();
  });

  it("ignores a vertical swipe", () => {
    render();
    touch("touchstart", 200, 0, 100);
    touch("touchmove", 210, 100, 300);
    touch("touchend", 350, 200, 300);
    expect(navigateLeft).not.toHaveBeenCalled();
  });

  it("seeks when the finger slides after a long press", () => {
    const { result } = render();
    video.currentTime = 20;
    touch("touchstart", 100, 0);
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(paused).toBe(true);
    touch("touchmove", 300, 700);
    expect(result.current).toEqual({ time: 70, startTime: 20, duration: 100 });
    touch("touchend", 300, 800);

    expect(video.currentTime).toBe(70);
    expect(paused).toBe(false);
    expect(result.current).toBeNull();
    expect(navigateLeft).not.toHaveBeenCalled();
  });

  it("restores playback on a double tap", () => {
    render();
    touch("touchstart", 100, 1000);
    expect(touch("touchend", 100, 1050).defaultPrevented).toBe(false);
    paused = true; // The first tap paused the video
    touch("touchstart", 100, 1200);
    expect(touch("touchend", 100, 1250).defaultPrevented).toBe(true);
    expect(onDoubleTap).toHaveBeenCalledOnce();
    expect(paused).toBe(false);
  });
});
