import {
  ArchiveIcon,
  SkipForwardIcon,
  Trash2Icon,
  Undo2Icon,
  XIcon,
} from "lucide-react";
import { FocusTrap } from "focus-trap-react";
import { type ReactNode, useEffect, useRef } from "react";

import type { FileMetadata } from "@/api/types";
import logoUrl from "@/assets/logo.svg";
import FileViewer from "@/components/widgets/FileViewer/FileViewer";
import PushButton from "@/components/widgets/PushButton/PushButton";
import { useShortcut } from "@/hooks/useShortcut";
import { useVideoGestures } from "@/hooks/useVideoGestures";
import { client } from "@/store/apiStore";
import { formatDuration, formatFileSize } from "@/utils/format";
import { getFileTitle } from "@/utils/tagGroups";

import { type Mark, useReview } from "./useReview";

// Above this number of files, the segments would be too thin to be seen.
const MAX_SEGMENTS = 60;

const MARK_COLORS: Record<Mark, string> = {
  archive: "bg-primary",
  delete: "bg-red-400",
  skip: "bg-content-faint",
};

const KEY =
  "rounded border border-current/25 px-1.5 font-mono text-xs leading-5 opacity-70 max-sm:hidden";
const DECISION =
  "flex h-11.5 items-center justify-center gap-2 rounded-field px-5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-text disabled:opacity-50 max-sm:h-13 max-sm:flex-1 max-sm:px-2 [&_svg]:size-4.5";
const SECONDARY = "border border-line bg-base-300 hover:bg-hover";

const getFacts = (file: FileMetadata) =>
  [
    file.width && file.height ? `${file.width} × ${file.height}` : "",
    file.duration ? formatDuration(Math.ceil(file.duration / 1000)) : "",
    formatFileSize(file.size),
    file.mime,
  ]
    .filter(Boolean)
    .join(", ");

function Progress({
  total,
  index,
  marks,
}: Readonly<{ total: number; index: number; marks: Mark[] }>) {
  if (total > MAX_SEGMENTS) {
    return (
      <div className="h-1 overflow-hidden rounded-full bg-edge">
        <div
          className="h-full rounded-full bg-primary"
          style={{ width: `${(100 * index) / total}%` }}
        />
      </div>
    );
  }
  const getColor = (i: number) => {
    const mark = marks[i];
    if (mark) return MARK_COLORS[mark];
    return i === index ? "bg-base-content" : "bg-edge";
  };
  return (
    <div className="flex gap-0.75" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <span
          key={`segment ${i + 1}`}
          className={`h-1 flex-1 rounded-full transition-colors ${getColor(i)}`}
        />
      ))}
    </div>
  );
}

function Message({
  title,
  text,
  children,
}: Readonly<{ title: string; text: string; children: ReactNode }>) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 p-6 text-center">
      <img src={logoUrl} alt="" className="size-22" />
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1.5 text-content-muted">{text}</p>
      </div>
      <div className="flex gap-2.5">{children}</div>
    </div>
  );
}

// Sorts the inbox: one file at a time, to archive, delete or skip.
function ReviewScreen({ onClose }: Readonly<{ onClose: () => void }>) {
  const {
    queue,
    index,
    marks,
    fileId,
    fileData,
    nextFile,
    hasError,
    retry,
    mark,
    undo,
  } = useReview();

  const onKey = (action: () => void) => (event: KeyboardEvent) => {
    if (!event.repeat) action();
  };
  const archive = () => mark("archive");
  const remove = () => mark("delete");
  const skip = () => mark("skip");
  useShortcut(
    {
      Escape: onClose,
      a: onKey(archive),
      A: onKey(archive), // Caps Lock
      d: onKey(remove),
      D: onKey(remove),
      s: onKey(skip),
      S: onKey(skip),
      z: onKey(undo),
      Z: onKey(undo),
      "Control+z": onKey(undo),
    },
    { exclusive: true },
  );

  // A swipe to the right archives, and to the left deletes.
  const fileRef = useRef<HTMLDivElement>(null);
  const gestures = { navigateLeft: archive, navigateRight: remove };
  useVideoGestures(fileRef, gestures);

  useEffect(() => {
    if (!nextFile?.mime?.startsWith("image/")) return;
    new Image().src = client.getFileUrl(nextFile.file_id);
  }, [nextFile]);

  const count = (value: Mark) => marks.filter((mark) => mark === value).length;

  const renderContent = () => {
    if (hasError) {
      return (
        <Message
          title="The inbox did not load"
          text="Check that hydrus is running, and that the access key can search files."
        >
          <PushButton variant="secondary" onClick={onClose}>
            Back to the library
          </PushButton>
          <PushButton onClick={retry}>Try again</PushButton>
        </Message>
      );
    }
    if (queue && fileId === undefined) {
      return (
        <Message
          title={queue.length === 0 ? "The inbox is empty" : "Review finished"}
          text={
            queue.length === 0
              ? "New files show up here when hydrus imports them."
              : `${count("archive")} archived, ${count("delete")} deleted, ${count("skip")} skipped`
          }
        >
          <PushButton onClick={onClose}>Back to the library</PushButton>
        </Message>
      );
    }
    return (
      <>
        <div
          ref={fileRef}
          className="relative mx-4 mt-4 mb-2.5 flex min-h-0 flex-1 touch-none items-center justify-center overflow-hidden select-none [-webkit-touch-callout:none]"
        >
          {fileId !== undefined && fileData ? (
            <div
              key={fileId}
              className="flex size-full animate-card-in items-center justify-center motion-reduce:animate-none"
            >
              <FileViewer fileId={fileId} fileData={fileData} {...gestures} />
            </div>
          ) : (
            <div className="loading size-8 loading-spinner text-content-muted" />
          )}
        </div>
        <div className="min-h-12 px-4 text-center">
          {fileData && (
            <>
              <h1 className="truncate font-semibold">
                {getFileTitle(fileData)}
              </h1>
              <p className="mt-0.5 font-mono text-xs text-content-muted">
                {getFacts(fileData)}
              </p>
            </>
          )}
          <p className="mt-1.5 text-xs text-content-muted pointer-fine:hidden">
            Swipe right to archive, left to delete
          </p>
        </div>
        <div className="flex justify-center gap-2.5 px-4 pt-4 pb-6">
          <button
            type="button"
            className={`${DECISION} ${SECONDARY} text-red-400`}
            title="Move to the trash of hydrus"
            disabled={!fileData}
            onClick={remove}
          >
            <Trash2Icon />
            Delete <kbd className={KEY}>D</kbd>
          </button>
          <button
            type="button"
            className={`${DECISION} ${SECONDARY}`}
            title="Leave in the inbox"
            disabled={!fileData}
            onClick={skip}
          >
            <SkipForwardIcon />
            Skip <kbd className={KEY}>S</kbd>
          </button>
          <button
            type="button"
            className={`${DECISION} bg-primary text-primary-content hover:brightness-110`}
            title="Keep, and take out of the inbox"
            disabled={!fileData}
            onClick={archive}
          >
            <ArchiveIcon />
            Archive <kbd className={KEY}>A</kbd>
          </button>
        </div>
      </>
    );
  };

  return (
    <FocusTrap
      focusTrapOptions={{ allowOutsideClick: true, escapeDeactivates: false }}
    >
      <div
        data-file-viewer
        className="fixed inset-0 z-40 flex animate-fade-in flex-col bg-viewer text-base-content motion-reduce:animate-none"
      >
        <header className="shrink-0 px-3">
          <div className="grid h-14 grid-cols-[1fr_auto_1fr] items-center text-sm font-medium [&_svg]:size-4.5">
            <button
              type="button"
              className="flex h-control items-center gap-2 justify-self-start rounded-field px-2 hover:bg-hover max-sm:h-11"
              title="Back to the library"
              onClick={onClose}
            >
              <XIcon />
              Review
            </button>
            <output className="font-semibold tabular-nums">
              {queue && fileId !== undefined
                ? `${index + 1} of ${queue.length.toLocaleString()}`
                : ""}
            </output>
            <button
              type="button"
              className="flex h-control items-center gap-2 justify-self-end rounded-field px-2 hover:bg-hover disabled:pointer-events-none disabled:opacity-40 max-sm:h-11"
              disabled={index === 0}
              onClick={undo}
            >
              <Undo2Icon />
              Undo <kbd className={KEY}>Z</kbd>
            </button>
          </div>
          {queue && queue.length > 0 && (
            <Progress total={queue.length} index={index} marks={marks} />
          )}
        </header>
        {renderContent()}
      </div>
    </FocusTrap>
  );
}

export default ReviewScreen;
