import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { usePageStore } from "@/store/pageStore";
import { useUIStateStore } from "@/store/uiStateStore";

import PhonePanel from "./PhonePanel";

vi.mock("@/components/widgets/TagList/TagList", () => ({
  default: () => <p>tag list</p>,
}));
vi.mock("@/components/widgets/FilePreview/FilePreview", () => ({
  default: () => <p>file preview</p>,
}));

const getHeight = () => useUIStateStore.getState().phonePanelHeightPercent;

describe("PhonePanel", () => {
  beforeEach(() => {
    useUIStateStore.setState({ phonePanelHeightPercent: 50 });
    usePageStore.setState({ activePageKey: "page", activeFileByPage: {} });
  });

  it("only offers the preview while a file is selected", () => {
    render(<PhonePanel onClose={vi.fn()} />);
    const preview = screen.getByRole<HTMLButtonElement>("button", {
      name: "Preview",
    });
    expect(preview.disabled).toBe(true);

    act(() => usePageStore.setState({ activeFileByPage: { page: 1 } }));
    fireEvent.click(preview);
    expect(screen.queryByText("file preview")).not.toBeNull();

    act(() => usePageStore.setState({ activeFileByPage: {} }));
    expect(screen.queryByText("tag list")).not.toBeNull();
  });

  it("resizes with the arrow keys, within limits", () => {
    render(<PhonePanel onClose={vi.fn()} />);
    const handle = screen.getByRole("button", { name: "Resize the panel" });
    fireEvent.keyDown(handle, { key: "ArrowUp" });
    expect(getHeight()).toBe(60);
    for (let i = 0; i < 9; i++) fireEvent.keyDown(handle, { key: "ArrowDown" });
    expect(getHeight()).toBe(30);
  });

  it("closes from its button", () => {
    const onClose = vi.fn();
    render(<PhonePanel onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Close the panel" }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
