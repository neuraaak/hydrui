import { describe, expect, it } from "vitest";

import { usePreferencesStore } from "@/store/preferencesStore";

import {
  defaultNamespacedColor,
  defaultUnnamespacedColor,
  namespaceColor,
} from "./tagColors";

const defaults = usePreferencesStore.getInitialState().tagColors;

describe("tag colors", () => {
  it("follows the theme while a color is at its default", () => {
    expect(namespaceColor("creator", defaults)).toBe("var(--tag-creator)");
    expect(namespaceColor("clothing", defaults)).toBe("var(--tag-namespaced)");
    expect(defaultNamespacedColor(defaults)).toBe("var(--tag-namespaced)");
    expect(defaultUnnamespacedColor(defaults)).toBe("var(--tag-unnamespaced)");
  });

  it("uses customized colors as they are", () => {
    const customized = {
      namespaceColors: { creator: "#123456" },
      defaultNamespacedColor: "#abcdef",
      defaultUnnamespacedColor: "#fedcba",
    };

    expect(namespaceColor("creator", customized)).toBe("#123456");
    expect(namespaceColor("clothing", customized)).toBe("#abcdef");
    expect(defaultUnnamespacedColor(customized)).toBe("#fedcba");
  });
});
