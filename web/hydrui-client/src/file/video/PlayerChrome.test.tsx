import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PlayerChrome } from "./PlayerChrome";

// jsdom has no full screen at all, like an iPhone outside of its videos.
describe("PlayerChrome", () => {
  afterEach(cleanup);

  it("opens the full screen of the iPhone with the button", () => {
    const player = document.createElement("video");
    player.webkitEnterFullscreen = vi.fn();
    render(<PlayerChrome player={player} />);
    fireEvent.click(screen.getByLabelText("Enter Fullscreen"));
    expect(player.webkitEnterFullscreen).toHaveBeenCalledOnce();
  });

  it("has no button without any full screen", () => {
    render(<PlayerChrome player={document.createElement("video")} />);
    expect(screen.queryByLabelText("Enter Fullscreen")).toBeNull();
  });
});
