import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { usePreferencesStore } from "@/store/preferencesStore";
import { initializeAppearance } from "@/utils/appearance";

import AppearanceSettings from "./AppearanceSettings";

describe("AppearanceSettings", () => {
  let stop: () => void;

  beforeEach(() => {
    usePreferencesStore.setState(usePreferencesStore.getInitialState());
    stop = initializeAppearance();
    render(<AppearanceSettings />);
  });

  afterEach(() => {
    cleanup();
    stop();
  });

  it("starts with the default appearance", () => {
    const root = document.documentElement;

    screen.getByRole("radio", { name: "Midnight", checked: true });
    screen.getByRole("radio", { name: "Compact", checked: true });
    screen.getByRole("radio", { name: "Subtle", checked: true });
    expect(root.dataset["theme"]).toBe("midnight");
    expect(root.style.getPropertyValue("--row-height")).toBe("24px");
  });

  it("applies a choice immediately and keeps the other ones", () => {
    const root = document.documentElement;

    fireEvent.click(screen.getByLabelText("Light"));
    fireEvent.click(screen.getByLabelText("Comfortable"));

    screen.getByRole("radio", { name: "Light", checked: true });
    expect(root.dataset["theme"]).toBe("light");
    expect(root.dataset["density"]).toBe("comfortable");
    expect(root.dataset["corners"]).toBe("subtle");
    expect(root.style.getPropertyValue("--row-height")).toBe("32px");
  });

  it("stops applying changes once it is unsubscribed", () => {
    stop();
    act(() => {
      usePreferencesStore
        .getState()
        .actions.setAppearance({ corners: "round" });
    });

    expect(document.documentElement.dataset["corners"]).toBe("subtle");
  });
});
