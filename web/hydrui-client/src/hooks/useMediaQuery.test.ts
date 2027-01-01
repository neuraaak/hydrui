import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useIsPhone } from "./useMediaQuery";

describe("useIsPhone", () => {
  afterEach(() => {
    cleanup();
    document.body.replaceChildren();
    vi.unstubAllGlobals();
  });

  it("keeps the layout until a video leaves the full screen", () => {
    const list = Object.assign(new EventTarget(), { matches: true });
    vi.stubGlobal("matchMedia", () => list);
    const video = document.createElement("video");
    document.body.append(video);
    const { result } = renderHook(() => useIsPhone());

    video.webkitDisplayingFullscreen = true;
    list.matches = false;
    act(() => void list.dispatchEvent(new Event("change")));
    expect(result.current).toBe(true);

    video.webkitDisplayingFullscreen = false;
    act(() => void video.dispatchEvent(new Event("webkitendfullscreen")));
    expect(result.current).toBe(false);
  });
});
