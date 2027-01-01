import { describe, expect, it } from "vitest";

import type { FileMetadata } from "@/api/types";

import {
  countOffsetsBelow,
  getFileTitle,
  getRowOffsets,
  getTagName,
  getTagRows,
  groupByNamespace,
} from "./tagGroups";

const toTags = (values: string[]) => values.map((value) => ({ value }));

describe("groupByNamespace", () => {
  it("orders namespaces and keeps the order of the tags inside of them", () => {
    const tags = toTags([
      "meta:highres",
      "sky",
      "clothing:hat",
      "creator:b",
      "character:me-tan",
      "creator:a",
      "cloud",
    ]);

    expect(groupByNamespace(tags).map((tag) => tag.value)).toEqual([
      "creator:b",
      "creator:a",
      "character:me-tan",
      "clothing:hat",
      "sky",
      "cloud",
      "meta:highres",
    ]);
  });

  it("treats a leading colon as no namespace", () => {
    const tags = toTags([":)", "creator:a", "sky"]);

    expect(groupByNamespace(tags).map((tag) => tag.value)).toEqual([
      "creator:a",
      ":)",
      "sky",
    ]);
  });
});

describe("getTagRows", () => {
  const tags = toTags(["creator:a", "creator:b", "sky"]);
  const toText = (rows: ReturnType<typeof getTagRows>) =>
    rows.map((row) =>
      row.isGroup ? `${row.namespace} (${row.size})` : row.tag.value,
    );

  it("adds a header above each namespace", () => {
    expect(toText(getTagRows(tags))).toEqual([
      "creator (2)",
      "creator:a",
      "creator:b",
      " (1)",
      "sky",
    ]);
  });

  it("only keeps the header of a collapsed namespace", () => {
    expect(toText(getTagRows(tags, new Set(["creator"])))).toEqual([
      "creator (2)",
      " (1)",
      "sky",
    ]);
  });
});

describe("getRowOffsets", () => {
  it("adds a gap before each group but the first", () => {
    const rows = getTagRows(toTags(["creator:a", "sky"]));

    expect(getRowOffsets(rows, 24, 6)).toEqual([0, 24, 54, 78, 102]);
  });

  it("returns only the total height of an empty list", () => {
    expect(getRowOffsets([], 24, 6)).toEqual([0]);
  });
});

describe("countOffsetsBelow", () => {
  it.each([
    [-10, 0],
    [0, 0],
    [1, 1],
    [54, 2],
    [1000, 5],
  ])("counts the offsets below %i", (position, expected) => {
    expect(countOffsetsBelow([0, 24, 54, 84, 108], position)).toBe(expected);
  });
});

describe("getTagName", () => {
  it.each([
    ["creator:a", "a"],
    ["sky", "sky"],
    [":)", ")"],
    ["creator:", "creator:"],
  ])("shortens %s", (tag, expected) => {
    expect(getTagName(tag)).toBe(expected);
  });
});

describe("getFileTitle", () => {
  const createFile = (tags: string[]) =>
    ({
      file_id: 7,
      tags: { all: { storage_tags: {}, display_tags: { "0": tags } } },
    }) as unknown as FileMetadata;

  it("uses the first tags without a namespace", () => {
    const file = createFile(["sky", "creator:a", "cat", "moon", "night"]);

    expect(getFileTitle(file)).toBe("cat, moon, night");
  });

  it("falls back to the id", () => {
    expect(getFileTitle(createFile(["creator:a"]))).toBe("File 7");
  });
});
