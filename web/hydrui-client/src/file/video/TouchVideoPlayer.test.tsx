import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TouchVideoPlayer } from "./TouchVideoPlayer";

const renderPlayer = () =>
  render(
    <TouchVideoPlayer
      fileUrl="http://localhost/video.mp4"
      autoPlay
      loop
      onCanPlay={vi.fn()}
      onError={vi.fn()}
    />,
  ).container.querySelector("video");

describe("TouchVideoPlayer", () => {
  beforeEach(() => {
    vi.spyOn(HTMLMediaElement.prototype, "load").mockReturnValue();
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockReturnValue();
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("plays inside of the page, without the native controls", () => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    const video = renderPlayer();
    expect(video?.hasAttribute("playsinline")).toBe(true);
    expect(video?.controls).toBe(false);
    expect(video?.muted).toBe(false);
  });

  it("starts without sound when the browser refuses the sound", async () => {
    const play = vi
      .spyOn(HTMLMediaElement.prototype, "play")
      .mockRejectedValueOnce(new DOMException("", "NotAllowedError"))
      .mockResolvedValue();
    const video = renderPlayer();
    await waitFor(() => expect(play).toHaveBeenCalledTimes(2));
    expect(video?.muted).toBe(true);
  });
});
