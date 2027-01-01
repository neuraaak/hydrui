import type { FileLayout } from "./fileLayout";

export interface SelectionOverflow {
  above: number;
  below: number;
}

export interface SelectionIndex {
  readonly length: number;
  at(position: number): number;
}

interface SelectionGeometry {
  selectionIndex: SelectionIndex;
  layout: FileLayout;
}

interface SelectionViewport extends SelectionGeometry {
  scrollTop: number;
  viewportHeight: number;
}

const EMPTY_SELECTION_INDEX: SelectionIndex = {
  length: 0,
  at: () => -1,
};

const fromSortedIndices = (indices: readonly number[]): SelectionIndex => ({
  length: indices.length,
  at: (position) => indices[position]!,
});

export function createSelectionIndex(
  selectedFileIds: readonly number[],
  fileIdToIndex: ReadonlyMap<number, number>,
  knownToBeInPageOrder = false,
): SelectionIndex {
  if (selectedFileIds.length === 0) return EMPTY_SELECTION_INDEX;

  if (knownToBeInPageOrder) {
    return {
      length: selectedFileIds.length,
      at: (position) => fileIdToIndex.get(selectedFileIds[position]!)!,
    };
  }

  let mappedLength = 0;
  let previousIndex = -1;
  let isOrdered = true;
  let everyFileIsMapped = true;

  for (const fileId of selectedFileIds) {
    const index = fileIdToIndex.get(fileId);
    if (index === undefined) {
      everyFileIsMapped = false;
      continue;
    }
    if (index < previousIndex) isOrdered = false;
    previousIndex = index;
    mappedLength += 1;
  }

  if (mappedLength === 0) return EMPTY_SELECTION_INDEX;

  if (everyFileIsMapped && isOrdered) {
    return {
      length: selectedFileIds.length,
      at: (position) => fileIdToIndex.get(selectedFileIds[position]!)!,
    };
  }

  const indices = new Array<number>(mappedLength);
  let position = 0;
  for (const fileId of selectedFileIds) {
    const index = fileIdToIndex.get(fileId);
    if (index !== undefined) {
      indices[position] = index;
      position += 1;
    }
  }
  if (!isOrdered) indices.sort((a, b) => a - b);

  return fromSortedIndices(indices);
}

const lowerBound = (selectionIndex: SelectionIndex, target: number) => {
  let low = 0;
  let high = selectionIndex.length;
  while (low < high) {
    const middle = low + Math.floor((high - low) / 2);
    if (selectionIndex.at(middle) < target) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }
  return low;
};

export function selectionIncludesIndex(
  selectionIndex: SelectionIndex,
  index: number,
): boolean {
  const position = lowerBound(selectionIndex, index);
  return (
    position < selectionIndex.length && selectionIndex.at(position) === index
  );
}

export function getSelectionOverflow({
  selectionIndex,
  layout,
  scrollTop,
  viewportHeight,
}: SelectionViewport): SelectionOverflow {
  if (selectionIndex.length === 0 || layout.length === 0) {
    return { above: 0, below: 0 };
  }
  const viewportBottom = scrollTop + viewportHeight;

  const topRow = layout.rowAt(scrollTop);
  const topBounds = layout.bounds(layout.rowStart(topRow));
  const isTopRowAbove = topBounds.top + topBounds.height <= scrollTop;
  const bottomRow = layout.rowAt(viewportBottom);
  const bottomBounds = layout.bounds(layout.rowStart(bottomRow));
  const isBottomRowBelow = bottomBounds.top >= viewportBottom;

  const above = lowerBound(
    selectionIndex,
    layout.rowStart(isTopRowAbove ? topRow + 1 : topRow),
  );
  const firstBelow = lowerBound(
    selectionIndex,
    layout.rowStart(isBottomRowBelow ? bottomRow : bottomRow + 1),
  );

  return { above, below: selectionIndex.length - firstBelow };
}

export function getSelectionScrollTarget(
  edge: "top" | "bottom",
  { selectionIndex, layout }: SelectionGeometry,
  viewportHeight: number,
): number | null {
  if (selectionIndex.length === 0) return null;

  const index = selectionIndex.at(
    edge === "top" ? 0 : selectionIndex.length - 1,
  );
  const { top, height } = layout.bounds(index);
  // Space that the layout keeps before the first row, or its header
  const margin = layout.bounds(0).top;

  return Math.max(
    0,
    edge === "top" ? top - margin : top + height + margin - viewportHeight,
  );
}

export function getViewerExitSelection(
  currentSelection: readonly number[],
  lastViewedFileId: number | null,
): number[] | null {
  return currentSelection.length === 1 && lastViewedFileId !== null
    ? [lastViewedFileId]
    : null;
}
