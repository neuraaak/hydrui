import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

declare global {
  // Only in Safari.
  interface HTMLVideoElement {
    webkitEnterFullscreen?: () => void;
    webkitDisplayingFullscreen?: boolean;
  }
}

// The same width as the max-sm variant of Tailwind.
export const PHONE_QUERY = "(width < 40rem)";

// The main way to point is a finger: phones and tablets.
export const TOUCH_QUERY = "(pointer: coarse)";

// jsdom does not have matchMedia.
export const matchesMedia = (query: string): boolean =>
  typeof window.matchMedia === "function" && window.matchMedia(query).matches;

export function watchMedia(query: string, onChange: () => void): () => void {
  if (typeof window.matchMedia !== "function") return () => {};
  const list = window.matchMedia(query);
  list.addEventListener("change", onChange);
  return () => list.removeEventListener("change", onChange);
}

export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => watchMedia(query, onChange),
    [query],
  );
  return useSyncExternalStore(subscribe, () => matchesMedia(query));
}

const isVideoFullscreen = () =>
  Array.from(document.querySelectorAll("video")).some(
    (video) => video.webkitDisplayingFullscreen,
  );

// Turning an iPhone makes the page wider, also behind a video in full screen.
// The layout waits for its end: removing the video would close it.
export function useIsPhone(): boolean {
  const [isPhone, setIsPhone] = useState(() => matchesMedia(PHONE_QUERY));
  useEffect(() => {
    const update = () => setIsPhone(matchesMedia(PHONE_QUERY));
    const stopWatching = watchMedia(PHONE_QUERY, () => {
      if (!isVideoFullscreen()) update();
    });
    // This event does not bubble.
    document.addEventListener("webkitendfullscreen", update, true);
    return () => {
      stopWatching();
      document.removeEventListener("webkitendfullscreen", update, true);
    };
  }, []);
  return isPhone;
}
