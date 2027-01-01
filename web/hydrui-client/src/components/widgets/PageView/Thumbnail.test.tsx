import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import type { FileMetadata } from "@/api/types";

import { Thumbnail } from "./Thumbnail";

vi.mock("@/store/apiStore", () => ({
  client: { getThumbnailUrl: (id: number) => `thumbnail/${id}` },
}));

// jsdom cannot draw on a canvas.
vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);

afterEach(cleanup);

const getFile = (blurhash: string) =>
  ({ file_id: 1, hash: "", width: 200, height: 100, blurhash }) as FileMetadata;

it("shows the blurred colors until the thumbnail loads", () => {
  const { container } = render(
    <Thumbnail
      fileId={1}
      fileData={getFile("UFEW%V~9DeyDB;wh#ZOq;pnox%s$Q.oyTIs7")}
    />,
  );
  expect(container.querySelector("canvas")).not.toBeNull();

  fireEvent.load(screen.getByRole("img"));
  expect(container.querySelector("canvas")).toBeNull();
});

it("ignores a blurhash that is not valid", () => {
  const { container } = render(
    <Thumbnail fileId={1} fileData={getFile("nope")} />,
  );
  expect(container.querySelector("canvas")).toBeNull();
  expect(screen.getByRole("img")).toBeDefined();
});
