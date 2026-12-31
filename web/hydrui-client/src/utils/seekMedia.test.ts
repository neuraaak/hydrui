import { describe, expect, it } from "vitest";

import { seekMedia } from "./seekMedia";

function createContainer(tag: string, duration: number, currentTime: number) {
  const container = document.createElement("div");
  const player = document.createElement(tag);
  Object.defineProperty(player, "duration", { value: duration });
  Object.defineProperty(player, "currentTime", {
    value: currentTime,
    writable: true,
  });
  container.append(player);
  return { container, player: player as HTMLVideoElement };
}

describe("seekMedia", () => {
  it.each(["video", "ogvjs"])("moves a %s player", (tag) => {
    const { container, player } = createContainer(tag, 60, 20);
    expect(seekMedia(container, 5)).toBe(true);
    expect(player.currentTime).toBe(25);
    seekMedia(container, -10);
    expect(player.currentTime).toBe(15);
  });

  it("stays inside of the media", () => {
    const { container, player } = createContainer("video", 8, 4);
    seekMedia(container, 5);
    expect(player.currentTime).toBe(8);
    seekMedia(container, -10);
    expect(player.currentTime).toBe(0);
  });

  it("ignores images and players that are not loaded", () => {
    expect(seekMedia(document.createElement("div"), 5)).toBe(false);
    expect(seekMedia(createContainer("video", NaN, 0).container, 5)).toBe(
      false,
    );
  });
});
