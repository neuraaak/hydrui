import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  DownloadIcon,
  EllipsisIcon,
  Maximize2Icon,
  TagIcon,
  XIcon,
} from "lucide-react";
import { createPortal } from "react-dom";

// Element of the status bar in which the page shows the selection actions.
export const SELECTION_ACTIONS_ID = "selection-actions";

interface SelectionActionsProps {
  count: number;
  archived: boolean;
  onOpen: () => void;
  // Runs an action of the file menu.
  onAction: (id: string) => void;
  onMore: (event: React.MouseEvent) => void;
  onClear: () => void;
}

function SelectionActions({
  count,
  archived,
  onOpen,
  onAction,
  onMore,
  onClear,
}: SelectionActionsProps) {
  const container = document.getElementById(SELECTION_ACTIONS_ID);
  if (!container) return null;

  return createPortal(
    <>
      <span className="selection-actions-count">{count} selected</span>
      <button type="button" onClick={onOpen}>
        <Maximize2Icon />
        <span>Open</span>
      </button>
      <button type="button" onClick={() => onAction("edit-tags")}>
        <TagIcon />
        <span>Edit tags</span>
      </button>
      {archived ? (
        <button type="button" onClick={() => onAction("unarchive")}>
          <ArchiveRestoreIcon />
          <span>Re-inbox</span>
        </button>
      ) : (
        <button type="button" onClick={() => onAction("archive")}>
          <ArchiveIcon />
          <span>Archive</span>
        </button>
      )}
      <button type="button" onClick={() => onAction("download")}>
        <DownloadIcon />
        <span>Download</span>
      </button>
      <button type="button" onClick={onMore}>
        <EllipsisIcon />
        <span>More</span>
      </button>
      <button
        type="button"
        onClick={onClear}
        title="Clear selection"
        aria-label="Clear selection"
      >
        <XIcon />
      </button>
    </>,
    container,
  );
}

export default SelectionActions;
