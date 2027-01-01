import { useMemo, useRef, useState } from "react";

import type { FileMetadata } from "@/api/types";
import { getDisplayTags } from "@/utils/tagGroups";

interface QuickFilter {
  id: string;
  label: string;
  hint: string;
  matches: (file: FileMetadata, tags: { value: string }[]) => boolean;
}

const hasNamespace = (tags: { value: string }[], namespace: string) =>
  tags.some(({ value }) => value.startsWith(`${namespace}:`));

export const QUICK_FILTERS: QuickFilter[] = [
  {
    id: "inbox",
    label: "Inbox",
    hint: "Files to archive or delete",
    matches: (file) => file.is_inbox === true,
  },
  {
    id: "favourites",
    label: "Favourites",
    hint: "Files that you like",
    matches: (file) => Object.values(file.ratings ?? {}).includes(true),
  },
  {
    id: "videos",
    label: "Videos",
    hint: "Video files",
    matches: (file) => file.mime?.startsWith("video/") === true,
  },
  {
    id: "no-creator",
    label: "No creator",
    hint: "Files without a creator tag",
    matches: (_, tags) => !hasNamespace(tags, "creator"),
  },
  {
    id: "no-rating",
    label: "No rating",
    hint: "Files without a rating tag",
    matches: (_, tags) => !hasNamespace(tags, "rating"),
  },
  {
    id: "few-tags",
    label: "Under 5 tags",
    hint: "Files that are hard to find with a search",
    matches: (_, tags) => tags.length < 5,
  },
];

// The filters that a file matches, as one bit each. They are kept with the
// metadata, because a page checks all of its files again while it loads.
const matchesByFile = new WeakMap<FileMetadata, number>();

function getMatches(file: FileMetadata): number {
  let bits = matchesByFile.get(file);
  if (bits === undefined) {
    const tags = getDisplayTags(file);
    bits = 0;
    for (const [i, filter] of QUICK_FILTERS.entries()) {
      if (filter.matches(file, tags)) bits |= 1 << i;
    }
    matchesByFile.set(file, bits);
  }
  return bits;
}

// Number of files that match every filter. Files without metadata yet are left
// out, and the list can have holes in their place.
export function countMatches(files: FileMetadata[]): number[] {
  const counts = QUICK_FILTERS.map(() => 0);
  // forEach skips the holes.
  files.forEach((file) => {
    const bits = getMatches(file);
    for (let i = 0; i < counts.length; i++) {
      if (bits & (1 << i)) counts[i]! += 1;
    }
  });
  return counts;
}

export function filterFiles(
  files: FileMetadata[],
  filterId: string,
): FileMetadata[] {
  const bit = 1 << QUICK_FILTERS.findIndex(({ id }) => id === filterId);
  return files.filter((file) => (getMatches(file) & bit) !== 0);
}

export interface FileView {
  fileIds: number[];
  fileIdToIndex: Map<number, number>;
  loadedFiles: FileMetadata[];
}

interface QuickFilterOptions extends FileView {
  pageKey: string;
  // The metadata loads into the same array, only the count changes.
  loadedFileCount: number;
  // Keeps the same files, for instance while one of them is open
  isFrozen: boolean;
}

// Narrows the files of a page to the ones that match a filter.
export function useQuickFilter({
  pageKey,
  fileIds,
  fileIdToIndex,
  loadedFiles,
  loadedFileCount,
  isFrozen,
}: QuickFilterOptions) {
  const [selected, setSelected] = useState<{
    pageKey: string;
    filterId: string;
  } | null>(null);
  // Every page starts without a filter.
  const filterId = selected?.pageKey === pageKey ? selected.filterId : null;

  const counts = useMemo(
    () => countMatches(loadedFiles),
    [loadedFiles, loadedFileCount],
  );

  const frozenIdsRef = useRef<number[] | null>(null);
  const view = useMemo<FileView>(() => {
    if (filterId === null) {
      frozenIdsRef.current = null;
      return { fileIds, fileIdToIndex, loadedFiles };
    }
    let files: FileMetadata[];
    if (isFrozen && frozenIdsRef.current) {
      files = frozenIdsRef.current.flatMap(
        (id) => loadedFiles[fileIdToIndex.get(id) ?? -1] ?? [],
      );
    } else {
      files = filterFiles(loadedFiles, filterId);
      frozenIdsRef.current = files.map((file) => file.file_id);
    }
    return {
      fileIds: files.map((file) => file.file_id),
      fileIdToIndex: new Map(files.map((file, i) => [file.file_id, i])),
      loadedFiles: files,
    };
  }, [
    fileIds,
    fileIdToIndex,
    loadedFiles,
    loadedFileCount,
    filterId,
    isFrozen,
  ]);

  return {
    filterId,
    setFilterId: (id: string | null) =>
      setSelected(id === null ? null : { pageKey, filterId: id }),
    counts,
    view,
  };
}
