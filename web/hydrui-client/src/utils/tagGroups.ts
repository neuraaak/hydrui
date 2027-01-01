import type { FileMetadata } from "@/api/types";
import { ContentUpdateAction } from "@/constants/contentUpdates";

// Namespaces shown first in tag lists. Other namespaces follow alphabetically.
const FIRST_NAMESPACES = ["creator", "character", "series", "person", "studio"];

// Namespaces shown last, after the tags without a namespace.
const LAST_NAMESPACES = ["meta", "rating"];

export function getNamespace(tag: string): string {
  return tag.substring(0, Math.max(0, tag.indexOf(":")));
}

// The tag without its namespace.
export function getTagName(tag: string): string {
  return tag.slice(tag.indexOf(":") + 1) || tag;
}

function getRank(namespace: string): number {
  const first = FIRST_NAMESPACES.indexOf(namespace);
  if (first !== -1) return first;
  const last = LAST_NAMESPACES.indexOf(namespace);
  if (last !== -1) return FIRST_NAMESPACES.length + 2 + last;
  return FIRST_NAMESPACES.length + (namespace === "" ? 1 : 0);
}

// Puts the tags of a namespace together, and keeps their order inside of it.
export function groupByNamespace<T extends { value: string }>(tags: T[]): T[] {
  const groups = new Map<string, T[]>();
  for (const tag of tags) {
    const namespace = getNamespace(tag.value);
    const group = groups.get(namespace);
    if (group) {
      group.push(tag);
    } else {
      groups.set(namespace, [tag]);
    }
  }
  return [...groups.entries()]
    .sort(([a], [b]) => getRank(a) - getRank(b) || a.localeCompare(b))
    .flatMap(([, group]) => group);
}

export type TagRow<T> =
  | { isGroup: true; namespace: string; size: number }
  | { isGroup: false; tag: T };

// Adds a header row above each group of tags. The tags must already be grouped.
// A collapsed namespace only keeps its header.
export function getTagRows<T extends { value: string }>(
  tags: T[],
  collapsed: ReadonlySet<string> = new Set(),
): TagRow<T>[] {
  const rows: TagRow<T>[] = [];
  let header: { isGroup: true; namespace: string; size: number } | undefined;
  for (const tag of tags) {
    const namespace = getNamespace(tag.value);
    if (header?.namespace !== namespace) {
      header = { isGroup: true, namespace, size: 0 };
      rows.push(header);
    }
    header.size++;
    if (!collapsed.has(namespace)) rows.push({ isGroup: false, tag });
  }
  return rows;
}

// Returns the top position of every row, and the total height as last item.
// Every group after the first one is preceded by a gap.
export function getRowOffsets(
  rows: { isGroup: boolean }[],
  rowHeight: number,
  groupGap: number,
): number[] {
  const offsets: number[] = [];
  let top = 0;
  for (const [i, { isGroup }] of rows.entries()) {
    if (isGroup && i > 0) top += groupGap;
    offsets.push(top);
    top += rowHeight;
  }
  offsets.push(top);
  return offsets;
}

// Returns the number of offsets that are lower than the position.
export function countOffsetsBelow(offsets: number[], position: number): number {
  let low = 0;
  let high = offsets.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (offsets[middle]! < position) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }
  return low;
}

// Lists the tags that hydrus shows for a file, grouped by namespace.
export function getDisplayTags(fileData: FileMetadata): { value: string }[] {
  const names = Object.values(fileData.tags ?? {}).flatMap(
    (service) => service.display_tags?.[ContentUpdateAction.ADD] ?? [],
  );
  return groupByNamespace(
    [...new Set(names)]
      .sort((a, b) => a.localeCompare(b))
      .map((value) => ({ value })),
  );
}

// Names a file after its first tags, as hydrus files have no name.
export function getFileTitle(fileData: FileMetadata): string {
  return (
    getDisplayTags(fileData)
      .filter(({ value }) => getNamespace(value) === "")
      .slice(0, 3)
      .map(({ value }) => value)
      .join(", ") || `File ${fileData.file_id}`
  );
}
