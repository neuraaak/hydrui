import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  DownloadIcon,
  EllipsisIcon,
  Maximize2Icon,
  TagIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";

import { formatFileSize } from "@/utils/format";

interface SelectionActionsProps {
  count: number;
  totalSize: number;
  archived: boolean;
  onOpen: () => void;
  // Runs an action of the file menu.
  onAction: (id: string) => void;
  onMore: (event: React.MouseEvent) => void;
  onClear: () => void;
}

const ACTION =
  "flex h-control shrink-0 items-center gap-1.5 rounded-field px-2.5 hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-primary-text max-sm:h-11 max-sm:min-w-10 max-sm:justify-center max-sm:px-0 [&_svg]:size-4 [&_svg]:shrink-0";

function ActionButton({
  icon,
  label,
  iconOnly = false,
  className = "",
  onClick,
}: Readonly<{
  icon: React.ReactNode;
  label: string;
  iconOnly?: boolean;
  className?: string;
  onClick: React.MouseEventHandler<HTMLButtonElement>;
}>) {
  return (
    <button
      type="button"
      className={`${ACTION} ${className}`}
      title={label}
      onClick={onClick}
    >
      {icon}
      {/* Only the icons fit in a narrow page. */}
      <span className={iconOnly ? "sr-only" : "@max-2xl:sr-only"}>{label}</span>
    </button>
  );
}

// Floats over the files while some of them are selected.
function SelectionActions({
  count,
  totalSize,
  archived,
  onOpen,
  onAction,
  onMore,
  onClear,
}: Readonly<SelectionActionsProps>) {
  return (
    <div className="pointer-events-none @container absolute inset-x-0 bottom-3 z-20 flex justify-center px-2">
      <fieldset
        data-selection-actions
        className="pointer-events-auto flex max-w-full min-w-0 items-center gap-0.5 rounded-[calc(var(--radius-field)+5px)] border border-edge bg-base-100 p-1 text-sm whitespace-nowrap shadow-popup"
      >
        <legend className="sr-only">Selection</legend>
        <output className="px-2.5 font-semibold tabular-nums">
          {count}
          <span className="font-normal text-content-muted @max-md:sr-only">
            {" "}
            selected{totalSize > 0 && `, ${formatFileSize(totalSize)}`}
          </span>
        </output>
        <ActionButton icon={<Maximize2Icon />} label="Open" onClick={onOpen} />
        <ActionButton
          icon={<TagIcon />}
          label="Edit tags"
          onClick={() => onAction("edit-tags")}
        />
        {archived ? (
          <ActionButton
            icon={<ArchiveRestoreIcon />}
            label="Re-inbox"
            onClick={() => onAction("unarchive")}
          />
        ) : (
          <ActionButton
            icon={<ArchiveIcon />}
            label="Archive"
            onClick={() => onAction("archive")}
          />
        )}
        <ActionButton
          icon={<DownloadIcon />}
          label="Download"
          onClick={() => onAction("download")}
        />
        <ActionButton
          icon={<Trash2Icon />}
          label="Delete"
          iconOnly
          className="text-red-400"
          onClick={() => onAction("delete")}
        />
        <ActionButton
          icon={<EllipsisIcon />}
          label="More"
          iconOnly
          onClick={onMore}
        />
        <ActionButton
          icon={<XIcon />}
          label="Clear selection"
          iconOnly
          onClick={onClear}
        />
      </fieldset>
    </div>
  );
}

export default SelectionActions;
