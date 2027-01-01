import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  ArrowLeftIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  DownloadIcon,
  ExternalLinkIcon,
  HeartIcon,
  InfoIcon,
  MessageSquareTextIcon,
} from "lucide-react";
import { FocusTrap } from "focus-trap-react";
import React, { useCallback, useEffect, useRef, useState } from "react";

import { FileMetadata } from "@/api/types";
import BrokenImageModal from "@/components/modals/BrokenImageModal/BrokenImageModal";
import ConfirmModal from "@/components/modals/ConfirmModal/ConfirmModal";
import FilePreview from "@/components/widgets/FilePreview/FilePreview";
import FileViewer, {
  UpdateAnnotationStateFn,
} from "@/components/widgets/FileViewer/FileViewer";
import PushButton from "@/components/widgets/PushButton/PushButton";
import { ContentUpdateAction } from "@/constants/contentUpdates";
import { useFavourite } from "@/hooks/useFavourite";
import { useShortcut } from "@/hooks/useShortcut";
import { useVideoGestures } from "@/hooks/useVideoGestures";
import { client } from "@/store/apiStore";
import { usePageActions } from "@/store/pageStore";
import { useToastActions } from "@/store/toastStore";
import { useUIStateActions, useUIStateStore } from "@/store/uiStateStore";
import { formatDuration } from "@/utils/format";
import { SEEK_SECONDS, seekMedia } from "@/utils/seekMedia";
import { getFileTitle } from "@/utils/tagGroups";

import Filmstrip from "./Filmstrip";
import { useOpenFromTile } from "./useOpenFromTile";
import ViewerTags from "./ViewerTags";

interface FileViewerModalProps {
  fileId: number;
  fileData?: FileMetadata | undefined;
  onClose: () => void;
  onPrevious: () => void;
  onNext: () => void;
  hasPrevious: boolean;
  hasNext: boolean;
  // The files of the page, and the place of the displayed one.
  fileIds: number[];
  index: number;
  onSelectIndex: (index: number) => void;
}

function nextAnnotationVisibility(
  currentVisibility: boolean,
  isNewFile: boolean,
  viewerCanShowAnnotations: boolean,
  fileHasAnnotations: boolean,
): boolean {
  if (!viewerCanShowAnnotations) return false;
  return isNewFile ? fileHasAnnotations : currentVisibility;
}

function generateFileName(file: FileMetadata): string {
  let fileName = file.file_id.toString();

  const tagsByNamespace: {
    creator: string[];
    character: string[];
    series: string[];
    "": string[];
  } = {
    creator: [],
    character: [],
    series: [],
    "": [],
  };

  if (file.tags) {
    for (const serviceObj of Object.values(file.tags)) {
      if (
        serviceObj.display_tags &&
        serviceObj.display_tags[ContentUpdateAction.ADD]
      ) {
        for (const tag of serviceObj.display_tags[ContentUpdateAction.ADD]) {
          if (tag.startsWith("::")) {
            tagsByNamespace[""].push(tag.slice(1));
          } else if (tag.startsWith("creator:")) {
            tagsByNamespace["creator"].push(tag.slice(8));
          } else if (tag.startsWith("character:")) {
            tagsByNamespace["character"].push(tag.slice(10));
          } else if (tag.startsWith("series:")) {
            tagsByNamespace["series"].push(tag.slice(7));
          } else {
            if (tag.indexOf(":") > -1) {
              const [, value] = tag.split(":");
              if (value) {
                tagsByNamespace[""].push(value);
              }
            } else {
              tagsByNamespace[""].push(tag);
            }
          }
        }
      }
    }
  }

  const orderedTags = [
    ...tagsByNamespace["creator"],
    ...tagsByNamespace["character"],
    ...tagsByNamespace["series"],
    ...tagsByNamespace[""],
  ];

  if (orderedTags.length > 0) {
    fileName += " - " + orderedTags.join(" ");
  }

  // Add extension based on mime type
  if (file.mime) {
    switch (file.mime) {
      case "image/jpeg":
        fileName += ".jpg";
        break;
      case "image/png":
        fileName += ".png";
        break;
      case "image/gif":
        fileName += ".gif";
        break;
      case "image/webp":
        fileName += ".webp";
        break;
      case "image/avif":
        fileName += ".avif";
        break;
      case "audio/ogg":
        fileName += ".ogg";
        break;
      case "audio/mpeg":
        fileName += ".mp3";
        break;
      case "audio/x-wav":
        fileName += ".wav";
        break;
      case "audio/midi":
      case "audio/x-midi":
        fileName += ".midi";
        break;
      case "video/ogg":
        fileName += ".ogv";
        break;
      case "video/mp4":
        fileName += ".mp4";
        break;
      case "video/webm":
        fileName += ".webm";
        break;
      case "video/x-matroska":
        fileName += ".mkv";
        break;
      case "video/x-msvideo":
        fileName += ".avi";
        break;
      case "application/pdf":
        fileName += ".pdf";
        break;
      case "image/vnd.adobe.photoshop":
        fileName += ".psd";
        break;
      case "application/x-shockwave-flash":
        fileName += ".swf";
        break;
    }
  }
  return fileName;
}

const HEADER_BUTTON =
  "flex size-control shrink-0 items-center justify-center rounded-field text-content-soft hover:bg-hover hover:text-base-content max-sm:size-11 [&_svg]:size-4.5";

const FileViewerModal: React.FC<FileViewerModalProps> = ({
  fileId,
  fileData,
  onClose,
  onPrevious,
  onNext,
  hasPrevious,
  hasNext,
  fileIds,
  index,
  onSelectIndex,
}) => {
  const { archiveFiles, unarchiveFiles } = usePageActions();
  const { addToast } = useToastActions();
  const { setViewerPanelsHidden } = useUIStateActions();
  const panelsHidden = useUIStateStore((state) => state.viewerPanelsHidden);
  // On a small screen the panel covers the file, so it starts closed.
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [isBrokenImageModalOpen, setIsBrokenImageModalOpen] = useState(false);
  const [canShowAnnotations, setCanShowAnnotations] = useState(false);
  const [showAnnotations, setShowAnnotations] = useState(false);
  const [hasUnsavedAnnotationChanges, setHasUnsavedAnnotationChanges] =
    useState(false);
  const [showDiscardModal, setShowDiscardModal] = useState(false);
  const annotationStateFileId = useRef<number | null>(null);
  const pendingViewerAction = useRef<(() => void) | null>(null);

  const handleUpdateAnnotationState = useCallback<UpdateAnnotationStateFn>(
    ({ viewerCanShowAnnotations, fileHasAnnotations }) => {
      const isNewFile = annotationStateFileId.current !== fileId;
      annotationStateFileId.current = fileId;
      setCanShowAnnotations(viewerCanShowAnnotations);
      setShowAnnotations((currentVisibility) =>
        nextAnnotationVisibility(
          currentVisibility,
          isNewFile,
          viewerCanShowAnnotations,
          fileHasAnnotations,
        ),
      );
    },
    [fileId],
  );

  const requestViewerAction = useCallback(
    (action: () => void) => {
      if (!hasUnsavedAnnotationChanges) {
        action();
        return;
      }
      pendingViewerAction.current = action;
      setShowDiscardModal(true);
    },
    [hasUnsavedAnnotationChanges],
  );

  const handleClose = useCallback(
    () => requestViewerAction(onClose),
    [onClose, requestViewerAction],
  );
  const handlePrevious = useCallback(() => {
    if (hasPrevious) requestViewerAction(onPrevious);
  }, [hasPrevious, onPrevious, requestViewerAction]);
  const handleNext = useCallback(() => {
    if (hasNext) requestViewerAction(onNext);
  }, [hasNext, onNext, requestViewerAction]);

  const handleToggleAnnotations = useCallback(() => {
    if (!showAnnotations) {
      setShowAnnotations(true);
      return;
    }
    requestViewerAction(() => setShowAnnotations(false));
  }, [requestViewerAction, showAnnotations]);

  const handleDiscard = useCallback(() => {
    const action = pendingViewerAction.current;
    pendingViewerAction.current = null;
    setShowDiscardModal(false);
    setHasUnsavedAnnotationChanges(false);
    action?.();
  }, []);

  const handleKeepEditing = useCallback(() => {
    pendingViewerAction.current = null;
    setShowDiscardModal(false);
  }, []);

  const previewRef = useRef<HTMLDivElement>(null);
  const { canFavourite, isFavourite, toggleFavourite } = useFavourite(fileData);

  // Each double tap gets a new key, to play the animation again.
  const [heart, setHeart] = useState({ key: 0, liked: false });
  const handleDoubleTap = () => {
    setHeart(({ key }) => ({ key: key + 1, liked: !isFavourite }));
    void toggleFavourite();
  };
  const gestures = {
    navigateLeft: hasPrevious ? handlePrevious : undefined,
    navigateRight: hasNext ? handleNext : undefined,
    onDoubleTap: canFavourite ? handleDoubleTap : undefined,
  };
  const scrub = useVideoGestures(previewRef, gestures);

  const handleFavouriteKey = (event: KeyboardEvent) => {
    if (!event.repeat) void toggleFavourite();
  };

  // Handle keyboard shortcuts
  useShortcut({
    Escape: handleClose,
    ArrowLeft: handlePrevious,
    ArrowRight: handleNext,
    f: handleFavouriteKey,
    F: handleFavouriteKey, // Caps Lock
    "Control+ArrowLeft": () => seekMedia(previewRef.current, -SEEK_SECONDS),
    "Control+ArrowRight": () => seekMedia(previewRef.current, SEEK_SECONDS),
  });

  useOpenFromTile(previewRef, fileId, fileData);

  useEffect(() => {
    const preview = previewRef.current;
    if (!preview) return;
    const handleClick = (event: MouseEvent) => {
      if (event.target === event.currentTarget) handleClose();
    };
    preview.addEventListener("click", handleClick);
    return () => preview.removeEventListener("click", handleClick);
  }, [handleClose]);

  useEffect(() => {
    if (!hasUnsavedAnnotationChanges) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedAnnotationChanges]);

  const handleToggleArchived = async () => {
    try {
      await (fileData?.is_inbox
        ? archiveFiles([fileId])
        : unarchiveFiles([fileId]));
    } catch (e) {
      addToast(`Error updating file: ${e}`, "error");
    }
  };

  const showBrokenImageReport = fileData?.mime === "image/vnd.adobe.photoshop";

  return (
    <FocusTrap focusTrapOptions={{ allowOutsideClick: true }}>
      <div
        data-file-viewer
        className="fixed inset-0 z-50 flex animate-fade-in flex-col bg-viewer motion-reduce:animate-none"
      >
        {/* Header */}
        <div className="grid min-h-[calc(var(--control-height)+12px)] grid-cols-[1fr_auto_1fr] items-center gap-2 px-[calc(var(--gutter)+6px)] max-[1000px]:grid-cols-[auto_1fr_auto]">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={handleClose}
              className="flex h-control shrink-0 items-center gap-2 rounded-field px-2 text-sm font-medium hover:bg-hover max-sm:h-11"
            >
              <ArrowLeftIcon className="size-4.5" />
              <span className="max-sm:sr-only">Library</span>
            </button>
            <h2 className="truncate text-sm font-semibold max-sm:hidden">
              {fileData ? getFileTitle(fileData) : "Loading file metadata..."}
            </h2>
          </div>
          <span className="text-sm whitespace-nowrap text-content-muted tabular-nums">
            {index + 1} of {fileIds.length}
          </span>
          <div className="flex items-center justify-end gap-0.5">
            {showBrokenImageReport && (
              <PushButton
                variant="muted"
                onClick={() => setIsBrokenImageModalOpen(true)}
              >
                Broken image?
              </PushButton>
            )}
            {fileData && canFavourite && (
              <button
                type="button"
                onClick={() => void toggleFavourite()}
                title={
                  isFavourite
                    ? "Remove from favourites (F)"
                    : "Add to favourites (F)"
                }
                aria-label="Favourite"
                aria-pressed={isFavourite}
                className={`${HEADER_BUTTON} aria-pressed:text-favourite`}
              >
                {isFavourite ? (
                  <HeartIcon fill="currentColor" />
                ) : (
                  <HeartIcon />
                )}
              </button>
            )}
            {canShowAnnotations && (
              <button
                type="button"
                onClick={handleToggleAnnotations}
                title={
                  showAnnotations
                    ? "Hide annotations"
                    : "Show or edit annotations"
                }
                className={HEADER_BUTTON}
              >
                <MessageSquareTextIcon />
              </button>
            )}
            {fileData && (
              <button
                type="button"
                onClick={handleToggleArchived}
                title={fileData.is_inbox ? "Archive" : "Re-inbox"}
                aria-label={fileData.is_inbox ? "Archive" : "Re-inbox"}
                className={HEADER_BUTTON}
              >
                {fileData.is_inbox ? <ArchiveIcon /> : <ArchiveRestoreIcon />}
              </button>
            )}
            <a
              href={client.getFileUrl(fileId)}
              target="_blank"
              rel="noopener noreferrer"
              className={`${HEADER_BUTTON} max-sm:hidden`}
              title="Open in new tab"
            >
              <ExternalLinkIcon />
            </a>
            <a
              href={`${client.getFileUrl(fileId, true)}`}
              download={fileData ? generateFileName(fileData) : ""}
              className={HEADER_BUTTON}
              title="Download"
            >
              <DownloadIcon />
            </a>
            {fileData && (
              <>
                <button
                  type="button"
                  onClick={() => setViewerPanelsHidden(!panelsHidden)}
                  title={
                    panelsHidden
                      ? "Show tags and details"
                      : "Hide tags and details"
                  }
                  aria-label="Tags and details"
                  aria-pressed={!panelsHidden}
                  className={`${HEADER_BUTTON} aria-pressed:text-primary-text max-[1000px]:hidden`}
                >
                  <InfoIcon />
                </button>
                <button
                  type="button"
                  onClick={() => setIsSheetOpen(!isSheetOpen)}
                  aria-label="Tags and details"
                  aria-pressed={isSheetOpen}
                  className={`${HEADER_BUTTON} aria-pressed:text-primary-text min-[1001px]:hidden`}
                >
                  <InfoIcon />
                </button>
              </>
            )}
          </div>
        </div>

        <div className="relative flex min-h-0 flex-1 items-stretch gap-gutter px-gutter">
          {/* Main content */}
          <div className="relative flex min-w-0 flex-1 items-center justify-center overflow-hidden rounded-thumbnail">
            {/* Navigation buttons */}
            <button
              onClick={handlePrevious}
              disabled={!hasPrevious}
              aria-label="Previous file"
              className="absolute left-2 z-10 flex max-sm:hidden size-11 items-center justify-center rounded-full border border-line bg-overlay text-base-content hover:bg-base-100 disabled:pointer-events-none disabled:opacity-0"
            >
              <ChevronLeftIcon className="size-5" />
            </button>

            <button
              onClick={handleNext}
              disabled={!hasNext}
              aria-label="Next file"
              className="absolute right-2 z-10 flex max-sm:hidden size-11 items-center justify-center rounded-full border border-line bg-overlay text-base-content hover:bg-base-100 disabled:pointer-events-none disabled:opacity-0"
            >
              <ChevronRightIcon className="size-5" />
            </button>

            {/* File content */}
            <div
              className="flex size-full items-center justify-center has-[video,[data-viewer]]:touch-none has-[video,[data-viewer]]:select-none has-[video,[data-viewer]]:[-webkit-touch-callout:none]"
              ref={previewRef}
            >
              <FileViewer
                fileId={fileId}
                fileData={fileData}
                autoActivate={true}
                showAnnotations={showAnnotations}
                onUpdateAnnotationState={handleUpdateAnnotationState}
                onAnnotationDirtyChange={setHasUnsavedAnnotationChanges}
                {...gestures}
              />
            </div>

            {heart.key > 0 && (
              <HeartIcon
                key={heart.key}
                fill={heart.liked ? "currentColor" : "none"}
                className="pointer-events-none absolute size-24 animate-heart text-red-500 drop-shadow-lg motion-reduce:animate-none motion-reduce:opacity-0"
                onAnimationEnd={() => setHeart({ key: 0, liked: false })}
              />
            )}
            {scrub && (
              <div className="pointer-events-none absolute top-6 z-20 w-[min(280px,calc(100%-48px))] rounded-box bg-black/75 px-4 pt-3 pb-3.5 text-center text-white">
                <span className="text-lg font-semibold tabular-nums">
                  {formatDuration(Math.floor(scrub.time))} /{" "}
                  {formatDuration(Math.floor(scrub.duration))}
                </span>
                <div className="mt-2.5 h-1 overflow-hidden rounded-xs bg-white/25 [&>div]:h-full [&>div]:bg-primary">
                  <div
                    style={{ width: `${(scrub.time / scrub.duration) * 100}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {fileData && (!panelsHidden || isSheetOpen) && (
            <aside
              aria-label="Tags and details"
              className={`w-75 shrink-0 overflow-y-auto rounded-box border border-line bg-base-100 max-[1000px]:absolute max-[1000px]:inset-x-gutter max-[1000px]:bottom-gutter max-[1000px]:z-20 max-[1000px]:max-h-[60%] max-[1000px]:w-auto max-[1000px]:shadow-popup ${panelsHidden ? "min-[1001px]:hidden" : ""} ${isSheetOpen ? "" : "max-[1000px]:hidden"}`}
            >
              <FilePreview fileId={fileId} detailsOnly={true} />
              <ViewerTags fileData={fileData} />
            </aside>
          )}
        </div>

        {fileIds.length > 1 && (
          <Filmstrip
            fileIds={fileIds}
            index={index}
            onSelect={(next) => requestViewerAction(() => onSelectIndex(next))}
          />
        )}

        {isBrokenImageModalOpen && (
          <BrokenImageModal onClose={() => setIsBrokenImageModalOpen(false)} />
        )}
        {showDiscardModal && (
          <ConfirmModal
            title="Discard Changes"
            message="You have unsaved annotation changes. Are you sure you want to discard them?"
            confirmLabel="Discard"
            cancelLabel="Keep Editing"
            onConfirm={handleDiscard}
            onCancel={handleKeepEditing}
          />
        )}
      </div>
    </FocusTrap>
  );
};

export default FileViewerModal;
