import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import Filmstrip from "./Filmstrip";

vi.mock("@/store/apiStore", () => ({
  client: { getThumbnailUrl: (id: number) => `thumbnail/${id}` },
}));

afterEach(cleanup);

it("renders only the thumbnails around the open file", () => {
  const onSelect = vi.fn();
  const fileIds = Array.from({ length: 5000 }, (_, i) => i + 1);
  render(<Filmstrip fileIds={fileIds} index={2500} onSelect={onSelect} />);

  expect(screen.getAllByRole("button").length).toBeLessThan(30);
  expect(
    screen.getByRole("button", { name: "File 2501", current: true }),
  ).toBeDefined();

  fireEvent.click(screen.getByRole("button", { name: "File 2502" }));
  expect(onSelect).toHaveBeenCalledWith(2501);
});
