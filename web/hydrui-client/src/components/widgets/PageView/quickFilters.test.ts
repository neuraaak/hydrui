import { cleanup, renderHook } from "@testing-library/react";
import { act } from "react";
import { afterEach, describe, expect, it } from "vitest";

import type { FileMetadata } from "@/api/types";

import {
  QUICK_FILTERS,
  countMatches,
  filterFiles,
  useQuickFilter,
} from "./quickFilters";

const createFile = (
  file_id: number,
  tags: string[],
  rest: Partial<FileMetadata> = {},
): FileMetadata => ({
  file_id,
  hash: String(file_id),
  mime: "image/png",
  is_inbox: false,
  tags: { all: { storage_tags: {}, display_tags: { "0": tags } } },
  ...rest,
});

const COMPLETE = ["creator:a", "rating:safe", "one", "two", "three"];

const idsOf = (files: FileMetadata[]) => files.map((file) => file.file_id);

describe("quick filters", () => {
  const files = [
    createFile(1, COMPLETE),
    createFile(2, COMPLETE, { is_inbox: true }),
    createFile(3, COMPLETE, { ratings: { like: true } }),
    createFile(4, COMPLETE, { mime: "video/webm" }),
    createFile(5, ["rating:safe", "one", "two", "three", "four"]),
    createFile(6, ["creator:a", "one", "two", "three", "four"]),
    createFile(7, ["creator:a", "rating:safe"]),
  ];

  it("find the files of their kind", () => {
    expect(
      QUICK_FILTERS.map(({ id }) => idsOf(filterFiles(files, id))),
    ).toEqual([[2], [3], [4], [5], [6], [7]]);
    expect(countMatches(files)).toEqual([1, 1, 1, 1, 1, 1]);
  });

  it("skip the files that are still loading", () => {
    const partial: FileMetadata[] = [];
    partial[3] = files[1]!;
    expect(countMatches(partial)[0]).toBe(1);
    expect(filterFiles(partial, "inbox")).toEqual([files[1]]);
  });
});

describe("useQuickFilter", () => {
  afterEach(cleanup);

  const createProps = (files: FileMetadata[], isFrozen = false) => ({
    pageKey: "search",
    fileIds: idsOf(files),
    fileIdToIndex: new Map(files.map((file, i) => [file.file_id, i])),
    loadedFiles: files,
    loadedFileCount: files.length,
    isFrozen,
  });
  const inbox = { is_inbox: true };
  const files = [
    createFile(1, [], inbox),
    createFile(2, []),
    createFile(3, [], inbox),
  ];

  it("gives the files that match, with their new positions", () => {
    const { result } = renderHook(useQuickFilter, {
      initialProps: createProps(files),
    });
    expect(result.current.view.fileIds).toEqual([1, 2, 3]);
    act(() => result.current.setFilterId("inbox"));
    expect(result.current.view.fileIds).toEqual([1, 3]);
    expect(result.current.view.fileIdToIndex.get(3)).toBe(1);
  });

  it("keeps an archived file until the viewer closes", () => {
    const { result, rerender } = renderHook(useQuickFilter, {
      initialProps: createProps(files),
    });
    act(() => result.current.setFilterId("inbox"));
    rerender(createProps(files, true));
    const archived = [createFile(1, []), ...files.slice(1)];
    rerender(createProps(archived, true));
    expect(result.current.view.fileIds).toEqual([1, 3]);
    expect(result.current.view.loadedFiles[0]?.is_inbox).toBe(false);
    rerender(createProps(archived));
    expect(result.current.view.fileIds).toEqual([3]);
  });

  it("starts again without a filter on another page", () => {
    const { result, rerender } = renderHook(useQuickFilter, {
      initialProps: createProps(files),
    });
    act(() => result.current.setFilterId("inbox"));
    rerender({ ...createProps(files), pageKey: "other" });
    expect(result.current.filterId).toBeNull();
    expect(result.current.view.fileIds).toEqual([1, 2, 3]);
  });
});
