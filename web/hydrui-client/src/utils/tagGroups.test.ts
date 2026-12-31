import { describe, expect, it } from "vitest";

import {
  countOffsetsBelow,
  getRowOffsets,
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

describe("getRowOffsets", () => {
  it("adds a gap between namespaces only", () => {
    const tags = toTags(["creator:a", "creator:b", "sky", "meta:x"]);

    expect(getRowOffsets(tags, 24, 6)).toEqual([0, 24, 54, 84, 108]);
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
