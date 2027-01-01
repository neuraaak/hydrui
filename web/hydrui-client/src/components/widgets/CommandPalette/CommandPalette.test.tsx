import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { client } from "@/store/apiStore";

import CommandPalette from "./CommandPalette";

describe("CommandPalette", () => {
  const onOpenChange = vi.fn();
  const onPickTag = vi.fn();
  const openSettings = vi.fn();

  beforeEach(() => {
    vi.spyOn(client, "searchTags").mockResolvedValue({
      tags: [{ value: "series:set", count: 12 }],
    } as Awaited<ReturnType<typeof client.searchTags>>);
    render(
      <CommandPalette
        open
        onOpenChange={onOpenChange}
        onPickTag={onPickTag}
        commandGroups={[
          {
            label: "View",
            items: [
              { id: "grid", label: "Show as grid", icon: null, run: vi.fn() },
            ],
          },
          {
            label: "Tucana",
            items: [
              {
                id: "settings",
                label: "Settings",
                icon: null,
                run: openSettings,
              },
            ],
          },
        ]}
      />,
    );
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  const type = (value: string) =>
    fireEvent.change(screen.getByRole("combobox"), { target: { value } });

  it("lists every command at first", () => {
    expect(screen.getAllByRole("option")).toHaveLength(2);
  });

  it("keeps the commands that match, then runs the one picked", () => {
    type("sett");
    expect(screen.getAllByRole("option")).toHaveLength(1);
    fireEvent.click(screen.getByRole("option", { name: "Settings" }));
    expect(openSettings).toHaveBeenCalledOnce();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("finds the tags of hydrus", async () => {
    type("set");
    await waitFor(() => screen.getByText("series:set"));
    fireEvent.click(screen.getByText("series:set"));
    expect(onPickTag).toHaveBeenCalledWith("series:set");
  });

  it("says when nothing matches", async () => {
    vi.mocked(client.searchTags).mockResolvedValue({
      tags: [],
    } as unknown as Awaited<ReturnType<typeof client.searchTags>>);
    type("zzz");
    await waitFor(() =>
      expect(screen.getByText("No tag or command matches.")).toBeTruthy(),
    );
    expect(screen.queryAllByRole("option")).toHaveLength(0);
  });
});
