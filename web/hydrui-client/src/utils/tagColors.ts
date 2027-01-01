import {
  DEFAULT_NAMESPACED_COLOR,
  DEFAULT_TAG_COLORS,
  DEFAULT_UNNAMESPACED_COLOR,
  type TagColorPreferences,
} from "@/store/preferencesStore";

// The default colors are hard to read on some themes, so a color that was left
// at its default follows the theme. A customized color is used as is.
export function namespaceColor(
  namespace: string,
  tagColors: TagColorPreferences,
): string {
  const color = tagColors.namespaceColors[namespace];
  if (!color) {
    return defaultNamespacedColor(tagColors);
  }
  return DEFAULT_TAG_COLORS[namespace] === color
    ? `var(--tag-${namespace})`
    : color;
}

export function defaultNamespacedColor(tagColors: TagColorPreferences): string {
  return tagColors.defaultNamespacedColor === DEFAULT_NAMESPACED_COLOR
    ? "var(--tag-namespaced)"
    : tagColors.defaultNamespacedColor;
}

export function defaultUnnamespacedColor(
  tagColors: TagColorPreferences,
): string {
  return tagColors.defaultUnnamespacedColor === DEFAULT_UNNAMESPACED_COLOR
    ? "var(--tag-unnamespaced)"
    : tagColors.defaultUnnamespacedColor;
}

// Color of the tags of a namespace, which is empty for the tags without one.
export function tagGroupColor(
  namespace: string,
  tagColors: TagColorPreferences,
): string {
  return namespace
    ? namespaceColor(namespace, tagColors)
    : defaultUnnamespacedColor(tagColors);
}
