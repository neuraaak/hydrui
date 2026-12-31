import { describe, expect, it } from "vitest";

import { createDoubleTapDetector, isSwipe } from "./gestures";

const at = (time: number, x = 100, y = 100) => ({ x, y, time });

describe("createDoubleTapDetector", () => {
  it("detects two short taps at the same place", () => {
    const isDoubleTap = createDoubleTapDetector();
    expect(isDoubleTap(at(0), at(50))).toBe(false);
    expect(isDoubleTap(at(200), at(250))).toBe(true);
    expect(isDoubleTap(at(400), at(450))).toBe(false);
  });

  it("ignores two fast swipes", () => {
    const isDoubleTap = createDoubleTapDetector();
    expect(isDoubleTap(at(0), at(100, 300))).toBe(false);
    expect(isDoubleTap(at(200), at(300, 300))).toBe(false);
  });

  it("ignores taps that are far apart, in time or in distance", () => {
    const isDoubleTap = createDoubleTapDetector();
    isDoubleTap(at(0), at(50));
    expect(isDoubleTap(at(1000), at(1050))).toBe(false);
    expect(isDoubleTap(at(1200, 300), at(1250, 300))).toBe(false);
  });
});

describe("isSwipe", () => {
  it("accepts a long swipe or a short and fast one", () => {
    expect(isSwipe(-120, 390, 1000)).toBe(true);
    expect(isSwipe(60, 390, 80)).toBe(true);
    expect(isSwipe(60, 390, 1000)).toBe(false);
    expect(isSwipe(20, 390, 10)).toBe(false);
  });
});
