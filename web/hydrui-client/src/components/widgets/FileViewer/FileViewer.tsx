import React, { useCallback, useEffect, useState } from "react";
import { ErrorBoundary } from "react-error-boundary";

import { FileMetadata } from "@/api/types";
import {
  HydrusFileType,
  categoryFromFiletype,
  filetypeEnumToString,
} from "@/constants/filetypes";
import { ViewDispatcher } from "@/file/dispatch";
import { client } from "@/store/apiStore";
import { usePreferencesStore } from "@/store/preferencesStore";

import Crash from "../Crash/Crash";

export type UpdateAnnotationStateFn = (props: {
  viewerCanShowAnnotations: boolean;
  fileHasAnnotations: boolean;
}) => void;

export interface FileViewerProps {
  fileId: number;
  fileData?: FileMetadata | undefined;

  // Whether or not to automatically activate potentially heavy media players
  autoActivate?: boolean;

  // Whether or not to automatically play videos and animations
  autoPlay?: boolean;

  // Whether or not to loop videos and animations
  loop?: boolean;

  // Whether or not the file is in preview mode
  isPreview?: boolean;

  // Whether or not to show annotations
  showAnnotations?: boolean;

  // A callback to report information about file/viewer annotations.
  onUpdateAnnotationState?: UpdateAnnotationStateFn;

  // A callback to report whether annotation edits have not been saved.
  onAnnotationDirtyChange?: (dirty: boolean) => void;

  navigateLeft?: (() => void) | undefined;
  navigateRight?: (() => void) | undefined;

  // Replaces the zoom that a double tap does on a touch screen.
  onDoubleTap?: (() => void) | undefined;
}

const FileViewerImpl: React.FC<FileViewerProps> = ({
  fileId,
  fileData,
  autoActivate = true,
  autoPlay = true,
  loop = true,
  isPreview = false,
  showAnnotations = false,
  onUpdateAnnotationState,
  onAnnotationDirtyChange,
  navigateLeft,
  navigateRight,
  onDoubleTap,
}) => {
  const {
    autopreviewFileTypes,
    actions: { addAutopreviewFileType },
  } = usePreferencesStore();
  if (!fileData) {
    return <div className="relative size-full overflow-hidden"></div>;
  }
  const category = categoryFromFiletype(fileData.filetype_enum);
  const shouldAutoActivate =
    autoActivate ||
    (fileData.filetype_enum
      ? autopreviewFileTypes.has(fileData.filetype_enum)
      : false) ||
    (category ? autopreviewFileTypes.has(category) : false);
  return (
    <MediaPlaceholder
      fileId={fileId}
      fileData={fileData}
      autoActivate={shouldAutoActivate}
      onAlwaysAutoActivate={addAutopreviewFileType}
    >
      <ViewDispatcher
        fileId={fileId}
        fileData={fileData}
        autoPlay={autoPlay}
        loop={loop}
        isPreview={isPreview}
        showAnnotations={showAnnotations}
        onUpdateAnnotationState={onUpdateAnnotationState}
        onAnnotationDirtyChange={onAnnotationDirtyChange}
        navigateLeft={navigateLeft}
        navigateRight={navigateRight}
        onDoubleTap={onDoubleTap}
      />
    </MediaPlaceholder>
  );
};

interface MediaPlaceholderProps {
  fileId: number;
  fileData: FileMetadata;
  children: React.ReactNode;
  onAlwaysAutoActivate?: (filetype: HydrusFileType) => void;
  autoActivate?: boolean;
}

const MediaPlaceholder: React.FC<MediaPlaceholderProps> = ({
  fileId,
  fileData,
  children,
  onAlwaysAutoActivate,
  autoActivate = true,
}) => {
  const thumbnailUrl = client.getThumbnailUrl(fileId);
  const [isActive, setIsActive] = useState(autoActivate);

  useEffect(() => {
    setIsActive(autoActivate);
  }, [fileId, autoActivate]);

  const handleActivate = useCallback(() => {
    setIsActive(true);
  }, []);

  const handleAutoActivate = useCallback(() => {
    if (fileData.filetype_enum) {
      onAlwaysAutoActivate?.(fileData.filetype_enum);
    }
  }, [fileData.filetype_enum, onAlwaysAutoActivate]);

  if (isActive) {
    return children;
  }

  return (
    <div className="relative size-full">
      {/* Blurred thumbnail for background */}
      <div className="absolute inset-0 [&_img]:size-full [&_img]:object-contain [&_img]:opacity-50 [&_img]:blur-sm">
        <img src={thumbnailUrl} alt="" />
      </div>

      {/* Overlay for activating the media viewer */}
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
        <button
          onClick={handleActivate}
          className="rounded-full bg-base-100/80 p-4 text-base-content transition-colors hover:bg-base-300/80"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="currentColor"
            className="size-12"
          >
            <path
              fillRule="evenodd"
              d="M4.5 5.653c0-1.426 1.529-2.33 2.779-1.643l11.54 6.348c1.295.712 1.295 2.573 0 3.285L7.28 19.991c-1.25.687-2.779-.217-2.779-1.643V5.653z"
              clipRule="evenodd"
            />
          </svg>
        </button>

        {fileData.filetype_enum && (
          <button
            onClick={handleAutoActivate}
            className="rounded-field bg-base-100/60 px-4 py-2 text-sm text-base-content/80 transition-colors hover:bg-base-300/60 hover:text-base-content"
          >
            Always auto-preview{" "}
            {filetypeEnumToString.get(fileData.filetype_enum)} files
          </button>
        )}
      </div>
    </div>
  );
};

function FileViewer(props: FileViewerProps) {
  const [errorInfo, setErrorInfo] = useState<React.ErrorInfo>();
  return (
    <ErrorBoundary
      fallbackRender={(props) => (
        <Crash componentName="FileViewer" errorInfo={errorInfo} {...props} />
      )}
      onError={(_, errorInfo) => setErrorInfo(errorInfo)}
    >
      <FileViewerImpl {...props} />
    </ErrorBoundary>
  );
}

export default FileViewer;
