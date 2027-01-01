import { CheckIcon } from "lucide-react";
import type React from "react";

import type { FileMetadata } from "@/api/types";
import type { FileLayoutMode } from "@/store/preferencesStore";

import { FileRow } from "./FileRow";
import { Thumbnail } from "./Thumbnail";
import type { TileBounds } from "./fileLayout";

interface FileTileProps extends React.HTMLAttributes<HTMLDivElement> {
  fileId: number;
  fileData: FileMetadata | undefined;
  mode: FileLayoutMode;
  bounds: TileBounds;
  isSelected: boolean;
  onToggle: () => void;
}

const TILE: Record<
  FileLayoutMode,
  { base: string; idle: string; selected: string }
> = {
  mosaic: {
    base: "rounded-thumbnail bg-base-300",
    idle: "",
    selected:
      "ring-2 ring-primary-edge ring-offset-1 ring-offset-base-100 in-data-[density=comfortable]:ring-offset-2",
  },
  grid: {
    base: "rounded-[calc(var(--thumbnail-radius)+4px)] p-1",
    idle: "hover:bg-tile-hover",
    selected: "bg-tile-selected inset-ring-2 inset-ring-primary-edge",
  },
  table: {
    base: "scroll-mt-9 items-center border-b border-line pl-10",
    idle: "hover:bg-tile-hover",
    selected: "bg-tile-selected",
  },
};

const CHECK: Record<FileLayoutMode, string> = {
  mosaic: "top-2 left-2 opacity-0 group-hover:opacity-100",
  grid: "top-2 left-2 opacity-0 group-hover:opacity-100",
  table: "top-1/2 left-2.5 -translate-y-1/2",
};

// One file of a page, at its position in the layout.
export function FileTile({
  fileId,
  fileData,
  mode,
  bounds,
  isSelected,
  onToggle,
  ...handlers
}: Readonly<FileTileProps>) {
  const { base, idle, selected } = TILE[mode];
  const checkColors =
    mode === "table"
      ? "border-edge text-transparent"
      : "border-white bg-[#0a0c10]/60 text-transparent";

  return (
    <div
      data-file-item
      data-file-id={fileId}
      className={`group absolute flex cursor-pointer focus:outline-hidden focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-primary-text ${base} ${
        isSelected ? selected : idle
      }`}
      style={bounds}
      tabIndex={0}
      role="button"
      aria-selected={isSelected}
      aria-label={`File ${fileId}`}
      {...handlers}
    >
      {mode === "table" ? (
        <FileRow fileId={fileId} fileData={fileData} />
      ) : (
        <Thumbnail
          fileId={fileId}
          fileData={fileData}
          fill={mode === "mosaic"}
          className="flex size-full items-center justify-center"
        />
      )}
      <button
        type="button"
        className={`absolute flex size-5 items-center justify-center rounded-[min(var(--radius-field),6px)] border aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-content aria-pressed:opacity-100 [&_svg]:size-3.5 [&_svg]:stroke-[2.5] ${CHECK[mode]} ${checkColors}`}
        tabIndex={-1}
        aria-label={`${isSelected ? "Deselect" : "Select"} file ${fileId}`}
        aria-pressed={isSelected}
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        onDoubleClick={(e) => e.stopPropagation()}
      >
        <CheckIcon />
      </button>
    </div>
  );
}
