import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useOverview } from "./useOverview";

const { client } = vi.hoisted(() => ({
  client: {
    getLibraryStats: vi.fn(),
    searchFiles: vi.fn(),
    getFileMetadata: vi.fn(),
  },
}));

vi.mock("@/store/apiStore", () => ({ client }));

const SIZES: Record<string, number> = {
  "system:filetype = image": 600,
  "system:filetype = animation": 0,
  "system:filetype = video": 300,
};

const getFile = (file_id: number) => ({
  file_id,
  tags: {
    all: { display_tags: { 0: file_id === 1 ? ["cat", "moon"] : ["moon"] } },
  },
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  client.getLibraryStats.mockImplementation((_, tags?: string[]) =>
    Promise.resolve({
      num_inbox: 1,
      num_archive: 2,
      size_inbox: 0,
      size_archive: tags ? (SIZES[tags[0]!] ?? 0) : 1000,
    }),
  );
  client.searchFiles.mockResolvedValue({ file_ids: [1, 2] });
  client.getFileMetadata.mockImplementation((ids: number[]) =>
    Promise.resolve({ metadata: ids.map(getFile) }),
  );
});

afterEach(cleanup);

describe("useOverview", () => {
  it("splits the storage by type, and counts the tags", async () => {
    const { result } = renderHook(() => useOverview(false));
    await waitFor(() => expect(result.current.missing).toEqual([3, 3, 3]));

    expect(
      result.current.fileTypes?.map(({ name, size }) => [name, size]),
    ).toEqual([
      ["Images", 600],
      ["Videos", 300],
      ["Other", 100],
    ]);
    expect(result.current.tags).toEqual([
      { value: "moon", count: 2 },
      { value: "cat", count: 1 },
    ]);
  });

  it("still lists files without the permission for the statistics", async () => {
    client.getLibraryStats.mockRejectedValue(new Error("403"));
    const { result } = renderHook(() => useOverview(false));
    await waitFor(() => expect(result.current.missing).toBeNull());

    expect(result.current.stats).toBeNull();
    expect(result.current.largest).toHaveLength(2);
    expect(client.getLibraryStats).toHaveBeenCalledOnce();
  });

  it("loads again after a pause", async () => {
    const { rerender } = renderHook(useOverview, { initialProps: true });
    expect(client.getLibraryStats).not.toHaveBeenCalled();

    rerender(false);
    await waitFor(() => expect(client.searchFiles).toHaveBeenCalledTimes(2));
  });
});
