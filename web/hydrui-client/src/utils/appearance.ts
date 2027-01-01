import { PHONE_QUERY, matchesMedia, watchMedia } from "@/hooks/useMediaQuery";
import {
  type AppearancePreferences,
  type Density,
  usePreferencesStore,
} from "@/store/preferencesStore";

// Height of a tag list row, in pixels.
const ROW_HEIGHT: Record<Density, number> = {
  compact: 24,
  normal: 28,
  comfortable: 32,
};

// On a phone, rows are high enough for a finger.
const PHONE_ROW_HEIGHT: Record<Density, number> = {
  compact: 36,
  normal: 40,
  comfortable: 44,
};

export const getRowHeight = (density: Density, isPhone: boolean): number =>
  (isPhone ? PHONE_ROW_HEIGHT : ROW_HEIGHT)[density];

// Space between two thumbnails, in pixels.
export const GRID_GAP: Record<Density, number> = {
  compact: 6,
  normal: 12,
  comfortable: 16,
};

// Space on the sides of the thumbnails, the same as --panel-padding.
export const GRID_PADDING: Record<Density, number> = {
  compact: 8,
  normal: 14,
  comfortable: 16,
};

export function applyAppearance(
  { theme, density, corners }: AppearancePreferences,
  root: HTMLElement = document.documentElement,
): void {
  root.dataset["theme"] = theme;
  root.dataset["density"] = density;
  root.dataset["corners"] = corners;
  const rowHeight = getRowHeight(density, matchesMedia(PHONE_QUERY));
  root.style.setProperty("--row-height", `${rowHeight}px`);
}

// Applies the saved appearance, and applies it again whenever it
// changes, or the window becomes as narrow as a phone.
export function initializeAppearance(): () => void {
  const apply = () =>
    applyAppearance(usePreferencesStore.getState().appearance);
  apply();
  const stopWatching = watchMedia(PHONE_QUERY, apply);
  const unsubscribe = usePreferencesStore.subscribe((state, previous) => {
    if (state.appearance !== previous.appearance) {
      apply();
    }
  });
  return () => {
    stopWatching();
    unsubscribe();
  };
}
