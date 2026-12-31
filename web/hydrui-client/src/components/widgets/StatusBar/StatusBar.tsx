import { PauseIcon, PlayIcon, XIcon } from "lucide-react";
import React from "react";

import { SELECTION_ACTIONS_ID } from "@/components/widgets/PageView/SelectionActions";
import { usePageStore } from "@/store/pageStore";
import { usePreferencesStore } from "@/store/preferencesStore";
import { useSearchStore } from "@/store/searchStore";
import { formatFileSize } from "@/utils/format";

import "./index.css";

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
    <div className="status-bar">
      <div className="status-bar-info">
        {metadataLoadController && !isSearching && (
          <button
            onClick={handlePauseToggle}
            className="status-bar-pause-button"
            title={isLoadingPaused ? "Resume loading" : "Pause loading"}
          >
            {isLoadingPaused ? (
              <PlayIcon fill="currentColor" className="status-bar-pause-icon" />
            ) : (
              <PauseIcon
                fill="currentColor"
                className="status-bar-pause-icon"
              />
            )}
          </button>
        )}
        <div className="status-bar-section">
          {pageType === "search" ? (
            // Search mode status
            searchStatus === "loading" || isLoadingFiles ? (
              <span className="status-bar-info">
                {(searchStatus === "loading" || isLoadingAwake) && (
                  <div className="status-bar-loading-spinner"></div>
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
                  className="status-bar-cancel-button"
                  title="Cancel loading"
                >
                  <XIcon className="status-bar-cancel-icon" />
                </button>
              </span>
            ) : searchStatus === "initial" ? (
              <span className="status-bar-text-muted">No search active</span>
            ) : loadedFiles.length > 0 ? (
              <span>
                {loadedFiles.length} file{loadedFiles.length !== 1 ? "s" : ""}
                {searchTags.length > 0 && (
                  <span className="status-bar-text-muted status-bar-text-indent">
                    for {searchTags.join(", ")}
                  </span>
                )}
              </span>
            ) : searchTags.length > 0 ? (
              <span className="status-bar-text-muted">
                No results for {searchTags.join(", ")}
              </span>
            ) : (
              <span className="status-bar-text-muted">No search active</span>
            )
          ) : (
            // Page mode status
            <span className="status-bar-info">
              {pageName && (
                <span className="status-bar-text-highlight">{pageName}:</span>
              )}
              {isLoadingFiles ? (
                <span className="status-bar-info">
                  {isLoadingAwake && (
                    <div className="status-bar-loading-spinner"></div>
                  )}
                  {loadedFileCount < totalFileCount
                    ? isLoadingPaused
                      ? `Loading paused (${loadedFileCount} of ${totalFileCount})`
                      : `Loading files (${loadedFileCount} of ${totalFileCount})...`
                    : "Loading..."}
                  <button
                    onClick={cancelCurrentPageLoad}
                    className="status-bar-cancel-button"
                    title="Cancel loading"
                  >
                    <XIcon className="status-bar-cancel-icon" />
                  </button>
                </span>
              ) : error ? (
                <span className="status-bar-text-error">{error}</span>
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
            <div className="status-bar-file-stats">
              {fileStats.images > 0 && (
                <span className="status-bar-file-stat">
                  {fileStats.images} images
                </span>
              )}
              {fileStats.videos > 0 && (
                <span className="status-bar-file-stat">
                  {fileStats.videos} videos
                </span>
              )}
              {fileStats.other > 0 && <span>{fileStats.other} other</span>}
            </div>
          )}
      </div>

      <div id={SELECTION_ACTIONS_ID} className="selection-actions"></div>

      {fileStats.totalSize > 0 && (
        <div className="status-bar-total-size">
          {formatFileSize(fileStats.totalSize)}
        </div>
      )}
      <input
        type="range"
        className="status-bar-thumbnail-size"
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
