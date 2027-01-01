import { useCallback, useSyncExternalStore } from "react";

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
