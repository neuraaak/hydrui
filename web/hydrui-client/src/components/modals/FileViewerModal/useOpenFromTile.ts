import { type RefObject, useLayoutEffect } from "react";

import type { FileMetadata } from "@/api/types";

// Moves the file from its tile on the page to its place in the viewer, when the
// viewer opens.
export function useOpenFromTile(
  previewRef: RefObject<HTMLElement | null>,
  fileId: number,
  fileData: FileMetadata | undefined,
) {
  useLayoutEffect(() => {
    const preview = previewRef.current;
    const tile = document.querySelector(
      `[data-file-item][data-file-id="${fileId}"] img`,
    );
    if (
      !preview?.animate ||
      !tile ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const from = tile.getBoundingClientRect();
    const to = preview.getBoundingClientRect();
    if (from.width === 0 || to.width === 0) return;

    // The width of the file in the viewer, which shrinks it to fit
    const width = fileData?.width || to.width;
    const ratio = width / (fileData?.height || to.height);
    const scale = from.width / Math.min(width, to.width, to.height * ratio);
    const x = from.left + from.width / 2 - (to.left + to.width / 2);
    const y = from.top + from.height / 2 - (to.top + to.height / 2);
    const animation = preview.animate(
      [
        { transform: `translate(${x}px, ${y}px) scale(${scale})` },
        { transform: "none" },
      ],
      { duration: 320, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
    );
    return () => animation.cancel();
    // Only when the viewer opens, and not for the next files.
  }, []);
}
