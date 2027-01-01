import { describe, expect, it } from "vitest";

import {
  type FileLayout,
  createGridLayout,
  createMosaicLayout,
  createTableLayout,
  getIndexRange,
  getIndicesInRect,
  getNeighbor,
} from "./fileLayout";
import {
  createSelectionIndex,
  getSelectionOverflow,
  getSelectionScrollTarget,
} from "./selectionNavigation";

const WIDTH = 1000;
const GAP = 8;
const RATIOS = [1.5, 0.66, 1, 2.2, 0.75, 1.78, 9, 0.1];
const ratioOf = (index: number) => RATIOS[index % RATIOS.length];

const rowsOf = (layout: FileLayout) =>
  Array.from({ length: layout.rowCount }, (_, row) => {
    const start = layout.rowStart(row);
    return Array.from({ length: layout.rowStart(row + 1) - start }, (_, i) =>
      layout.bounds(start + i),
    );
  });

describe("createMosaicLayout", () => {
  const layout = createMosaicLayout(100, WIDTH, 150, GAP, GAP, ratioOf);

  it("fills the width with every row but the last", () => {
    for (const row of rowsOf(layout).slice(0, -1)) {
      const last = row[row.length - 1]!;
      expect(row[0]!.left).toBe(GAP);
      expect(last.left + last.width).toBeCloseTo(WIDTH - GAP);
    }
  });

  it("keeps the files in order, without losing any", () => {
    expect(rowsOf(layout).flat()).toHaveLength(100);
    for (let i = 0; i < 100; i++) {
      const row = layout.rowOf(i);
      expect(i).toBeGreaterThanOrEqual(layout.rowStart(row));
      expect(i).toBeLessThan(layout.rowStart(row + 1));
    }
  });

  it("keeps the proportions, within limits", () => {
    const { width, height } = layout.bounds(0);
    expect(width / height).toBeCloseTo(1.5);
    const wide = layout.bounds(6);
    expect(wide.width / wide.height).toBeCloseTo(2.8);
  });

  it("does not stretch the last row", () => {
    const short = createMosaicLayout(1, WIDTH, 150, GAP, GAP, () => 1);
    expect(short.bounds(0)).toEqual({
      left: GAP,
      top: GAP,
      width: 150,
      height: 150,
    });
  });

  it("uses squares until the proportions are known", () => {
    const unknown = createMosaicLayout(
      1,
      WIDTH,
      150,
      GAP,
      GAP,
      () => undefined,
    );
    expect(unknown.bounds(0).width).toBe(150);
  });

  it("stays inside of a page that is narrower than a file", () => {
    const narrow = createMosaicLayout(3, 200, 400, GAP, GAP, () => 2);
    expect(narrow.bounds(0).width).toBeCloseTo(200 - 2 * GAP);
    expect(narrow.rowCount).toBe(3);
  });

  it("handles an empty page and a page without a size", () => {
    expect(createMosaicLayout(0, WIDTH, 150, GAP, GAP, ratioOf).rowCount).toBe(
      0,
    );
    expect(
      Number.isFinite(createMosaicLayout(5, 0, 150, GAP, GAP, ratioOf).height),
    ).toBe(true);
  });
});

describe("createGridLayout", () => {
  const layout = createGridLayout(20, WIDTH, 150, GAP, GAP);

  it("puts as many squares in a row as fit", () => {
    expect(layout.rowStart(1)).toBe(6);
    expect(layout.rowCount).toBe(4);
    expect(layout.height).toBe(GAP + 4 * (150 + GAP));
  });

  it("starts at the top of the page", () => {
    expect(layout.bounds(0).top).toBe(GAP);
    expect(layout.rowAt(0)).toBe(0);
  });
});

describe("createTableLayout", () => {
  it("leaves room for the header", () => {
    const layout = createTableLayout(3, WIDTH, 48, 36);
    expect(layout.bounds(1)).toEqual({
      left: 0,
      top: 84,
      width: WIDTH,
      height: 48,
    });
    expect(layout.height).toBe(36 + 3 * 48);
  });
});

describe("getIndexRange", () => {
  it("lists the files of the rows in view", () => {
    const layout = createGridLayout(20, WIDTH, 150, GAP, GAP);
    expect(getIndexRange(layout, 0, 200)).toEqual({
      firstIndex: 0,
      lastIndex: 12,
    });
    expect(getIndexRange(layout, 500, 9999)).toEqual({
      firstIndex: 18,
      lastIndex: 20,
    });
  });
});

describe("getIndicesInRect", () => {
  it("lists the files that the rectangle touches", () => {
    const layout = createGridLayout(20, WIDTH, 150, GAP, GAP);
    const second = layout.bounds(1);
    expect(
      getIndicesInRect(layout, {
        left: second.left + 10,
        top: second.top + 10,
        width: 10,
        height: 160,
      }),
    ).toEqual([1, 7]);
  });
});

describe("getNeighbor", () => {
  const layout = createGridLayout(20, WIDTH, 150, GAP, GAP);

  it("stays on the row to the left and to the right", () => {
    expect(getNeighbor(layout, 1, "ArrowLeft")).toBe(0);
    expect(getNeighbor(layout, 6, "ArrowLeft")).toBeNull();
    expect(getNeighbor(layout, 5, "ArrowRight")).toBeNull();
    expect(getNeighbor(layout, 19, "ArrowRight")).toBeNull();
  });

  it("goes to the closest file above and below", () => {
    expect(getNeighbor(layout, 8, "ArrowUp")).toBe(2);
    expect(getNeighbor(layout, 8, "ArrowDown")).toBe(14);
    expect(getNeighbor(layout, 17, "ArrowDown")).toBe(19);
    expect(getNeighbor(layout, 2, "ArrowUp")).toBeNull();
    expect(getNeighbor(layout, 19, "ArrowDown")).toBeNull();
  });
});

describe("selection in a layout", () => {
  const fileIds = Array.from({ length: 20 }, (_, i) => i + 100);
  const fileIdToIndex = new Map(fileIds.map((id, i) => [id, i]));
  const selectionIndex = createSelectionIndex([100, 101, 119], fileIdToIndex);
  const layout = createGridLayout(20, WIDTH, 150, GAP, GAP);

  it("counts the selected files out of view", () => {
    expect(
      getSelectionOverflow({
        selectionIndex,
        layout,
        scrollTop: 160,
        viewportHeight: 200,
      }),
    ).toEqual({ above: 2, below: 1 });
    expect(
      getSelectionOverflow({
        selectionIndex,
        layout,
        scrollTop: 0,
        viewportHeight: 1000,
      }),
    ).toEqual({ above: 0, below: 0 });
  });

  it("finds where to scroll to show them", () => {
    const geometry = { selectionIndex, layout };
    expect(getSelectionScrollTarget("top", geometry, 200)).toBe(0);
    expect(getSelectionScrollTarget("bottom", geometry, 200)).toBe(
      layout.height - 200,
    );
  });
});
