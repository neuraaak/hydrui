import {
  type AppearancePreferences,
  type Density,
  usePreferencesStore,
} from "@/store/preferencesStore";

// Height of a tag list row, in pixels.
export const ROW_HEIGHT: Record<Density, number> = {
  compact: 24,
  normal: 28,
  comfortable: 32,
};

// Space between two thumbnails and around the grid, in pixels.
export const GRID_GAP: Record<Density, number> = {
  compact: 4,
  normal: 8,
  comfortable: 14,
};

export function applyAppearance(
  { theme, density, corners }: AppearancePreferences,
  root: HTMLElement = document.documentElement,
): void {
  root.dataset["theme"] = theme;
  root.dataset["density"] = density;
  root.dataset["corners"] = corners;
  root.style.setProperty("--row-height", `${ROW_HEIGHT[density]}px`);
}

// Applies the saved appearance, and applies it again whenever it changes.
export function initializeAppearance(): () => void {
  applyAppearance(usePreferencesStore.getState().appearance);
  return usePreferencesStore.subscribe((state, previous) => {
    if (state.appearance !== previous.appearance) {
      applyAppearance(state.appearance);
    }
  });
}
