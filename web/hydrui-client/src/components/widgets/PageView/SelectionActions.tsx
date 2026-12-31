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

const ACTION =
  "flex h-control items-center gap-1.5 rounded-field px-2 text-base-content hover:bg-hover [&_svg]:size-4 [&_svg]:shrink-0";

function ActionButton({
  icon,
  label,
  onClick,
}: Readonly<{
  icon: React.ReactNode;
  label: string;
  onClick: React.MouseEventHandler<HTMLButtonElement>;
}>) {
  return (
    <button type="button" className={ACTION} onClick={onClick}>
      {icon}
      {/* Only the icons fit on a phone. */}
      <span className="max-sm:sr-only">{label}</span>
    </button>
  );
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
      <span className="flex h-row items-center rounded-field bg-primary px-2.5 font-medium text-primary-content">
        {count} selected
      </span>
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
      <ActionButton icon={<EllipsisIcon />} label="More" onClick={onMore} />
      <button
        type="button"
        onClick={onClear}
        className={ACTION}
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
