export interface TileBounds {
  left: number;
  top: number;
  width: number;
  height: number;
}

// Position of every file of a page. Rows come one below the other, and the
// files of a row are next to each other in the order of the page.
export interface FileLayout {
  readonly length: number;
  readonly rowCount: number;
  readonly height: number;
  // Index of the first file of a row. One row past the end gives the length.
  rowStart(row: number): number;
  rowOf(index: number): number;
  // Last row that starts at or above a position.
  rowAt(y: number): number;
  bounds(index: number): TileBounds;
}

interface UniformLayoutOptions {
  length: number;
  columns: number;
  // Each tile is centered in a cell, which shares the width with the others.
  cellWidth: number;
  tileWidth: number;
  tileHeight: number;
  gap: number;
  // Space around the files, and before the first row.
  padding: number;
  top: number;
}

const clamp = (value: number, low: number, high: number) =>
  Math.max(low, Math.min(high, value));

function createUniformLayout({
  length,
  columns,
  cellWidth,
  tileWidth,
  tileHeight,
  gap,
  padding,
  top,
}: UniformLayoutOptions): FileLayout {
  const rowCount = Math.ceil(length / columns);
  const rowSize = tileHeight + gap;
  return {
    length,
    rowCount,
    height: top + rowCount * rowSize - (rowCount && gap) + padding,
    rowStart: (row) => Math.min(row * columns, length),
    rowOf: (index) => Math.floor(index / columns),
    rowAt: (y) =>
      clamp(Math.floor((y - top) / rowSize), 0, Math.max(0, rowCount - 1)),
    bounds: (index) => ({
      left:
        padding +
        (index % columns) * (cellWidth + gap) +
        (cellWidth - tileWidth) / 2,
      top: top + Math.floor(index / columns) * rowSize,
      width: tileWidth,
      height: tileHeight,
    }),
  };
}

// Square tiles of the same size.
export function createGridLayout(
  length: number,
  width: number,
  tileSize: number,
  gap: number,
  padding: number,
): FileLayout {
  const inner = width - 2 * padding;
  const columns = Math.max(1, Math.floor(inner / (tileSize + gap)));
  return createUniformLayout({
    length,
    columns,
    cellWidth: Math.max(tileSize, (inner - (columns - 1) * gap) / columns),
    tileWidth: tileSize,
    tileHeight: tileSize,
    gap,
    padding,
    top: gap,
  });
}

// One file per row, below a header.
export function createTableLayout(
  length: number,
  width: number,
  rowHeight: number,
  headerHeight: number,
): FileLayout {
  return createUniformLayout({
    length,
    columns: 1,
    cellWidth: width,
    tileWidth: width,
    tileHeight: rowHeight,
    gap: 0,
    padding: 0,
    top: headerHeight,
  });
}

// Files outside of these proportions are cropped in the mosaic.
const MIN_RATIO = 0.45;
const MAX_RATIO = 2.8;

const lowerBound = (values: number[], isBefore: (value: number) => boolean) => {
  let low = 0;
  let high = values.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (isBefore(values[middle]!)) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }
  return low;
};

// Tiles with the proportions of the files. Every row fills the width, with the
// height that is the closest to the target.
export function createMosaicLayout(
  length: number,
  width: number,
  targetHeight: number,
  gap: number,
  padding: number,
  getRatio: (index: number) => number | undefined,
): FileLayout {
  const inner = Math.max(1, width - 2 * padding);
  const rowStarts: number[] = [];
  const rowTops: number[] = [];
  const rowHeights: number[] = [];
  const lefts = new Array<number>(length);
  const widths = new Array<number>(length);
  let top = gap;

  const addRow = (start: number, end: number, height: number) => {
    rowStarts.push(start);
    rowTops.push(top);
    rowHeights.push(height);
    let left = padding;
    for (let i = start; i < end; i++) {
      // The width of a tile still is its ratio until its row is complete.
      widths[i] = Math.min(widths[i]! * height, inner);
      lefts[i] = left;
      left += widths[i]! + gap;
    }
    top += height + gap;
  };

  const fillHeight = (count: number, ratios: number) =>
    Math.max(1, inner - (count - 1) * gap) / ratios;

  let start = 0;
  let ratios = 0;
  for (let i = 0; i < length; i++) {
    const ratio = clamp(getRatio(i) ?? 1, MIN_RATIO, MAX_RATIO);
    widths[i] = ratio;
    const height = fillHeight(i - start + 1, ratios + ratio);
    if (height > targetHeight) {
      ratios += ratio;
      continue;
    }
    const heightWithout =
      i > start ? fillHeight(i - start, ratios) : Number.POSITIVE_INFINITY;
    if (heightWithout - targetHeight < targetHeight - height) {
      addRow(start, i, heightWithout);
      start = i;
      ratios = ratio;
    } else {
      addRow(start, i + 1, height);
      start = i + 1;
      ratios = 0;
    }
  }
  if (start < length) {
    addRow(
      start,
      length,
      Math.min(targetHeight, fillHeight(length - start, ratios)),
    );
  }

  const rowOf = (index: number) =>
    Math.max(0, lowerBound(rowStarts, (value) => value <= index) - 1);

  return {
    length,
    rowCount: rowStarts.length,
    height: Math.max(top, 2 * gap),
    rowStart: (row) => rowStarts[row] ?? length,
    rowOf,
    rowAt: (y) => Math.max(0, lowerBound(rowTops, (value) => value <= y) - 1),
    bounds: (index) => {
      const row = rowOf(index);
      return {
        left: lefts[index]!,
        top: rowTops[row]!,
        width: widths[index]!,
        height: rowHeights[row]!,
      };
    },
  };
}

// Files of the rows that touch a vertical range.
export function getIndexRange(
  layout: FileLayout,
  top: number,
  bottom: number,
): { firstIndex: number; lastIndex: number } {
  return {
    firstIndex: layout.rowStart(layout.rowAt(top)),
    lastIndex: layout.rowStart(layout.rowAt(bottom) + 1),
  };
}

// Files that touch a rectangle.
export function getIndicesInRect(
  layout: FileLayout,
  rect: TileBounds,
): number[] {
  const { firstIndex, lastIndex } = getIndexRange(
    layout,
    rect.top,
    rect.top + rect.height,
  );
  const indices: number[] = [];
  for (let i = firstIndex; i < lastIndex; i++) {
    const tile = layout.bounds(i);
    if (
      tile.left + tile.width >= rect.left &&
      tile.left <= rect.left + rect.width &&
      tile.top + tile.height >= rect.top &&
      tile.top <= rect.top + rect.height
    ) {
      indices.push(i);
    }
  }
  return indices;
}

// File that an arrow key moves to. Left and right stay on the same row, up and
// down go to the file of the next row whose center is the closest.
export function getNeighbor(
  layout: FileLayout,
  index: number,
  key: string,
): number | null {
  const row = layout.rowOf(index);
  if (key === "ArrowLeft") {
    return index > layout.rowStart(row) ? index - 1 : null;
  }
  if (key === "ArrowRight") {
    return index + 1 < layout.rowStart(row + 1) ? index + 1 : null;
  }

  const targetRow = key === "ArrowUp" ? row - 1 : row + 1;
  if (targetRow < 0 || targetRow >= layout.rowCount) return null;
  const getCenter = (i: number) => {
    const { left, width } = layout.bounds(i);
    return left + width / 2;
  };
  const center = getCenter(index);
  let closest = layout.rowStart(targetRow);
  for (let i = closest + 1; i < layout.rowStart(targetRow + 1); i++) {
    if (Math.abs(getCenter(i) - center) < Math.abs(getCenter(closest) - center))
      closest = i;
  }
  return closest;
}
