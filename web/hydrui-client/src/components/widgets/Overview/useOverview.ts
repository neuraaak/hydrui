import { useEffect, useState } from "react";

import type { FileMetadata, LibraryStats } from "@/api/types";
import { SortFilesBy } from "@/constants/sort";
import { client } from "@/store/apiStore";
import { getDisplayTags } from "@/utils/tagGroups";

// hydrus does not list its most used tags, so they come from recent files.
const RECENT_FILES = 200;
const TAG_COUNT = 7;
const LARGEST_COUNT = 5;

const FILE_TYPES = [
  { name: "Images", search: "system:filetype = image", color: "bg-chart-1" },
  {
    name: "Animations",
    search: "system:filetype = animation",
    color: "bg-chart-2",
  },
  { name: "Videos", search: "system:filetype = video", color: "bg-chart-3" },
];

export const TO_COMPLETE = [
  {
    name: "No creator",
    hint: "Files without a creator tag",
    search: "system:number of creator tags = 0",
  },
  {
    name: "No rating",
    hint: "Files without a rating tag",
    search: "system:number of rating tags = 0",
  },
  {
    name: "Under 5 tags",
    hint: "Hard to find with a search",
    search: "system:number of tags < 5",
  },
];

export interface FileType {
  name: string;
  color: string;
  size: number;
}

export interface Overview {
  // Each part is undefined while it loads, and null when hydrus refused it.
  stats?: LibraryStats | null;
  fileTypes?: FileType[] | null;
  missing?: number[] | null;
  tags?: { value: string; count: number }[] | null;
  recentCount?: number;
  largest?: FileMetadata[] | null;
}

export const getFileCount = (stats: LibraryStats) =>
  stats.num_inbox + stats.num_archive;
export const getTotalSize = (stats: LibraryStats) =>
  (stats.size_inbox ?? 0) + (stats.size_archive ?? 0);

export function countTags(files: FileMetadata[]) {
  const counts = new Map<string, number>();
  for (const { value } of files.flatMap(getDisplayTags)) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return [...counts]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value))
    .slice(0, TAG_COUNT);
}

async function getFirstFiles(
  sort: SortFilesBy,
  limit: number,
  signal: AbortSignal,
): Promise<FileMetadata[]> {
  const { file_ids: fileIds } = await client.searchFiles(
    {
      tags: ["system:everything", `system:limit = ${limit}`],
      file_sort_type: sort,
      file_sort_asc: false,
    },
    signal,
  );
  const ids = fileIds.slice(0, limit);
  if (ids.length === 0) return [];
  return (await client.getFileMetadata(ids, signal)).metadata;
}

async function getFileTypes(stats: LibraryStats, signal: AbortSignal) {
  const types: FileType[] = [];
  let rest = getTotalSize(stats);
  for (const { name, search, color } of FILE_TYPES) {
    const size = getTotalSize(await client.getLibraryStats(signal, [search]));
    types.push({ name, color, size });
    rest -= size;
  }
  types.push({ name: "Other", color: "bg-chart-4", size: rest });
  return types.filter(({ size }) => size > 0);
}

async function getMissing(signal: AbortSignal) {
  const counts: number[] = [];
  for (const { search } of TO_COMPLETE) {
    counts.push(getFileCount(await client.getLibraryStats(signal, [search])));
  }
  return counts;
}

// The requests run one after the other, because hydrus answers nothing else
// during a search. They stop while the overview is paused, then start again.
export function useOverview(isPaused: boolean): Overview {
  const [overview, setOverview] = useState<Overview>({});

  useEffect(() => {
    if (isPaused) return;
    const controller = new AbortController();
    const { signal } = controller;

    const load = async <T>(
      request: () => Promise<T>,
      toPart: (result: T | null) => Overview,
    ) => {
      if (signal.aborted) return null;
      const result = await request().catch((error) => {
        if (!signal.aborted) console.error("Failed to load a part:", error);
        return null;
      });
      if (signal.aborted) return null;
      setOverview((current) => ({ ...current, ...toPart(result) }));
      return result;
    };

    const loadAll = async () => {
      const stats = await load(
        () => client.getLibraryStats(signal),
        (stats) => ({ stats }),
      );
      await load(
        () => getFirstFiles(SortFilesBy.FILESIZE, LARGEST_COUNT, signal),
        (largest) => ({ largest }),
      );
      await load(
        () => getFirstFiles(SortFilesBy.IMPORT_TIME, RECENT_FILES, signal),
        (files) => ({
          tags: files && countTags(files),
          recentCount: files?.length ?? 0,
        }),
      );
      // The other parts need the same permission.
      if (!stats) {
        if (!signal.aborted) {
          setOverview((current) => ({
            ...current,
            fileTypes: null,
            missing: null,
          }));
        }
        return;
      }
      await load(
        () => getFileTypes(stats, signal),
        (fileTypes) => ({ fileTypes }),
      );
      await load(
        () => getMissing(signal),
        (missing) => ({ missing }),
      );
    };
    loadAll().catch(console.error);

    return () => controller.abort();
  }, [isPaused]);

  return overview;
}
