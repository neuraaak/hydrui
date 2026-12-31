// Movement under which a touch is still a tap or a long press, in pixels.
export const TOUCH_SLOP = 10;

const TAP_MS = 300;
const DOUBLE_TAP_MS = 300;
const DOUBLE_TAP_DISTANCE = 40;

export interface TouchPoint {
  x: number;
  y: number;
  time: number;
}

// Returns a function that takes the start and the end of each touch, and says
// whether the touch completes a double tap.
export function createDoubleTapDetector() {
  let lastTap: TouchPoint | null = null;
  return (start: TouchPoint, end: TouchPoint): boolean => {
    const isTap =
      end.time - start.time < TAP_MS &&
      Math.hypot(end.x - start.x, end.y - start.y) <= TOUCH_SLOP;
    const isDoubleTap =
      isTap &&
      lastTap !== null &&
      start.time - lastTap.time < DOUBLE_TAP_MS &&
      Math.hypot(end.x - lastTap.x, end.y - lastTap.y) <= DOUBLE_TAP_DISTANCE;
    // A third tap must not count as another double tap.
    lastTap = isTap && !isDoubleTap ? end : null;
    return isDoubleTap;
  };
}

// The distance after which releasing the finger changes the file.
export const swipeThreshold = (width: number) => Math.min(200, width / 4);

// A swipe counts when it is long enough, or short but fast.
export function isSwipe(dx: number, width: number, duration: number): boolean {
  const distance = Math.abs(dx);
  return (
    distance > swipeThreshold(width) ||
    (distance > 40 && distance / Math.max(1, duration) > 0.3)
  );
}
