import {
  ArchiveBoxIcon,
  ArchiveBoxXMarkIcon,
  ArrowDownTrayIcon,
  ArrowsPointingOutIcon,
  EllipsisHorizontalIcon,
  TagIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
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
        <ArrowsPointingOutIcon />
        <span>Open</span>
      </button>
      <button type="button" onClick={() => onAction("edit-tags")}>
        <TagIcon />
        <span>Edit tags</span>
      </button>
      {archived ? (
        <button type="button" onClick={() => onAction("unarchive")}>
          <ArchiveBoxXMarkIcon />
          <span>Re-inbox</span>
        </button>
      ) : (
        <button type="button" onClick={() => onAction("archive")}>
          <ArchiveBoxIcon />
          <span>Archive</span>
        </button>
      )}
      <button type="button" onClick={() => onAction("download")}>
        <ArrowDownTrayIcon />
        <span>Download</span>
      </button>
      <button type="button" onClick={onMore}>
        <EllipsisHorizontalIcon />
        <span>More</span>
      </button>
      <button
        type="button"
        onClick={onClear}
        title="Clear selection"
        aria-label="Clear selection"
      >
        <XMarkIcon />
      </button>
    </>,
    container,
  );
}

export default SelectionActions;
