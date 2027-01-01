import { PauseIcon, PlayIcon, XIcon } from "lucide-react";
import React from "react";

import { SELECTION_ACTIONS_ID } from "@/components/widgets/PageView/SelectionActions";
import { usePageStore } from "@/store/pageStore";
import { usePreferencesStore } from "@/store/preferencesStore";
import { useSearchStore } from "@/store/searchStore";
import { formatFileSize } from "@/utils/format";

const StatusBar: React.FC = () => {
  const { searchTags, searchStatus } = useSearchStore();
  const {
    thumbnailSize,
    actions: { setThumbnailSize },
  } = usePreferencesStore();
  const {
    loadedFiles,
    isLoadingFiles,
    isLoadingPaused,
    isLoadingAwake,
    pageType,
    pageName,
    error,
    loadedFileCount,
    totalFileCount,
    metadataLoadController,
    actions: { cancelCurrentPageLoad, setIsLoadingPaused },
  } = usePageStore();

  const handlePauseToggle = () => {
    setIsLoadingPaused(!isLoadingPaused);
  };

  // Calculate file stats
  const fileStats = loadedFiles.reduce(
    (stats, file) => {
      const totalSize = stats.totalSize + (file.size || 0);
      const mime = file.mime || "";

      if (mime.startsWith("image/")) {
        return { ...stats, images: stats.images + 1, totalSize };
      } else if (mime.startsWith("video/")) {
        return { ...stats, videos: stats.videos + 1, totalSize };
      } else {
        return { ...stats, other: stats.other + 1, totalSize };
      }
    },
    { images: 0, videos: 0, other: 0, totalSize: 0 },
  );

  const isSearching = pageType === "search" && searchStatus === "loading";

  return (
    <div className="flex h-[calc(var(--control-height)+12px)] items-center justify-between gap-3 px-2 text-sm whitespace-nowrap text-content-soft max-sm:has-[#selection-actions:not(:empty)]:[&>:not(#selection-actions)]:hidden">
      <div className="flex min-w-0 items-center">
        {metadataLoadController && !isSearching && (
          <button
            onClick={handlePauseToggle}
            className="mr-1 flex items-center justify-center rounded-field text-content-soft hover:text-base-content"
            title={isLoadingPaused ? "Resume loading" : "Pause loading"}
          >
            {isLoadingPaused ? (
              <PlayIcon fill="currentColor" className="size-4" />
            ) : (
              <PauseIcon fill="currentColor" className="size-4" />
            )}
          </button>
        )}
        <div className="mr-3 overflow-hidden text-ellipsis">
          {pageType === "search" ? (
            // Search mode status
            searchStatus === "loading" || isLoadingFiles ? (
              <span className="flex min-w-0 items-center">
                {(searchStatus === "loading" || isLoadingAwake) && (
                  <div className="loading mr-2 size-3.5 loading-spinner text-primary-edge"></div>
                )}
                {!isSearching &&
                isLoadingFiles &&
                loadedFileCount < totalFileCount
                  ? isLoadingPaused
                    ? `Loading paused (${loadedFileCount} of ${totalFileCount})`
                    : `Loading files (${loadedFileCount} of ${totalFileCount})...`
                  : "Searching..."}
                <button
                  onClick={cancelCurrentPageLoad}
                  className="ml-2 rounded-field text-red-400 hover:bg-red-500/20 hover:text-red-300"
                  title="Cancel loading"
                >
                  <XIcon className="size-4" />
                </button>
              </span>
            ) : searchStatus === "initial" ? (
              <span className="text-content-muted">No search active</span>
            ) : loadedFiles.length > 0 ? (
              <span>
                {loadedFiles.length} file{loadedFiles.length !== 1 ? "s" : ""}
                {searchTags.length > 0 && (
                  <span className="ml-1 text-content-muted">
                    for {searchTags.join(", ")}
                  </span>
                )}
              </span>
            ) : searchTags.length > 0 ? (
              <span className="text-content-muted">
                No results for {searchTags.join(", ")}
              </span>
            ) : (
              <span className="text-content-muted">No search active</span>
            )
          ) : (
            // Page mode status
            <span className="flex min-w-0 items-center">
              {pageName && (
                <span className="mr-1 text-primary-soft">{pageName}:</span>
              )}
              {isLoadingFiles ? (
                <span className="flex min-w-0 items-center">
                  {isLoadingAwake && (
                    <div className="loading mr-2 size-3.5 loading-spinner text-primary-edge"></div>
                  )}
                  {loadedFileCount < totalFileCount
                    ? isLoadingPaused
                      ? `Loading paused (${loadedFileCount} of ${totalFileCount})`
                      : `Loading files (${loadedFileCount} of ${totalFileCount})...`
                    : "Loading..."}
                  <button
                    onClick={cancelCurrentPageLoad}
                    className="ml-2 rounded-field text-red-400 hover:bg-red-500/20 hover:text-red-300"
                    title="Cancel loading"
                  >
                    <XIcon className="size-4" />
                  </button>
                </span>
              ) : error ? (
                <span className="text-red-400">{error}</span>
              ) : loadedFiles.length > 0 ? (
                `${loadedFiles.length} file${loadedFiles.length !== 1 ? "s" : ""}`
              ) : (
                "No files"
              )}
            </span>
          )}
        </div>

        {loadedFiles.length > 0 &&
          fileStats.images + fileStats.videos + fileStats.other > 0 && (
            <div className="text-xs text-content-muted max-[1100px]:hidden">
              {fileStats.images > 0 && (
                <span className="mr-2">{fileStats.images} images</span>
              )}
              {fileStats.videos > 0 && (
                <span className="mr-2">{fileStats.videos} videos</span>
              )}
              {fileStats.other > 0 && <span>{fileStats.other} other</span>}
            </div>
          )}
      </div>

      <div
        id={SELECTION_ACTIONS_ID}
        className="flex min-w-0 [scrollbar-width:none] items-center gap-1 overflow-x-auto empty:hidden max-sm:flex-1 max-sm:justify-between"
      ></div>

      {fileStats.totalSize > 0 && (
        <div className="ml-auto text-xs text-content-muted max-[1100px]:hidden">
          {formatFileSize(fileStats.totalSize)}
        </div>
      )}
      <input
        type="range"
        className="w-24 shrink-0 accent-primary-text max-[1100px]:ml-auto"
        aria-label="Thumbnail size"
        title="Thumbnail size"
        min={60}
        max={400}
        step={10}
        value={thumbnailSize}
        onChange={(e) => setThumbnailSize(Number(e.currentTarget.value))}
      />
    </div>
  );
};

export default StatusBar;
