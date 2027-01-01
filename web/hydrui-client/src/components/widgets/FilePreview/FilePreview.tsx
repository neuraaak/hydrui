import { ArchiveIcon, ArchiveRestoreIcon } from "lucide-react";
import React, { useEffect, useMemo, useState } from "react";

import type { FileMetadata } from "@/api/types";
import FileRating from "@/components/widgets/FileRating/FileRating";
import FileViewer from "@/components/widgets/FileViewer/FileViewer";
import { ServiceType } from "@/constants/services";
import { useFileRatings } from "@/hooks/useFileRatings";
import { usePageActions, usePageStore } from "@/store/pageStore";
import { useServices } from "@/store/servicesStore";
import { useToastStore } from "@/store/toastStore";
import {
  formatDuration,
  formatFileSize,
  formatTimestamp,
  formatTimestampFull,
} from "@/utils/format";
import { saveRating } from "@/utils/saveRating";
import { getDisplayTags, getNamespace } from "@/utils/tagGroups";

import { getFileDomains, getFileTimeImported } from "./fileMetadata";

// Names a file after its first tags, as hydrus files have no name.
function getTitle(fileData: FileMetadata): string {
  return (
    getDisplayTags(fileData)
      .filter(({ value }) => getNamespace(value) === "")
      .slice(0, 3)
      .map(({ value }) => value)
      .join(", ") || `File ${fileData.file_id}`
  );
}

interface FilePreviewProps {
  // Shows this file instead of the active one.
  fileId?: number;
  // Shows only the metadata and the ratings.
  detailsOnly?: boolean;
}

const FilePreview: React.FC<FilePreviewProps> = ({
  fileId,
  detailsOnly = false,
}) => {
  const {
    activePageKey,
    activeFileByPage,
    loadedFiles,
    fileIdToIndex,
    isLoadingFiles,
  } = usePageStore();
  const [hasError, setHasError] = useState(false);
  const [updatingServices, setUpdatingServices] = useState<Set<string>>(
    new Set(),
  );
  const activeFileId =
    fileId ?? (activePageKey ? activeFileByPage[activePageKey] : undefined);
  const activeFileIndex = activeFileId
    ? (fileIdToIndex.get(activeFileId) ?? -1)
    : -1;
  const fileData = loadedFiles[activeFileIndex];
  const services = useServices();
  const { ratings, likeRatings } = useFileRatings(fileData || null);
  const { archiveFiles, unarchiveFiles } = usePageActions();
  // The first like is next to the title, the other ratings are in the list.
  const favourite = detailsOnly ? undefined : likeRatings[0];
  const listedRatings = ratings.filter((rating) => rating !== favourite);
  const {
    actions: { addToast },
  } = useToastStore();

  const { domains, timeImported } = useMemo(() => {
    if (!fileData) {
      return {
        domains: [],
        timeImported: undefined,
      };
    }
    return {
      domains: getFileDomains(fileData, services),
      timeImported: getFileTimeImported(fileData, services),
    };
  }, [fileData, services]);

  // Reset loading state when file changes
  useEffect(() => {
    setHasError(false);
  }, [activeFileId]);

  const handleRatingChange = async (
    serviceKey: string,
    rating: boolean | number | null,
  ) => {
    if (!activeFileId || activeFileIndex === -1) return;

    setUpdatingServices((prev) => new Set([...prev, serviceKey]));
    try {
      await saveRating(activeFileId, serviceKey, rating);
    } catch (error) {
      console.error("Failed to update rating:", error);
      addToast("Failed to update rating", "error");
    } finally {
      setUpdatingServices((prev) => {
        const next = new Set(prev);
        next.delete(serviceKey);
        return next;
      });
    }
  };

  const handleArchive = async () => {
    if (!fileData) return;
    try {
      await (fileData.is_inbox ? archiveFiles : unarchiveFiles)([
        fileData.file_id,
      ]);
    } catch (error) {
      console.error("Failed to update the file:", error);
      addToast("Failed to update the file", "error");
    }
  };
  const archiveLabel = fileData?.is_inbox ? "Archive" : "Re-inbox";

  if (!activeFileId) {
    return (
      <div className="grow rounded-box border border-line bg-base-100 py-4 text-center text-sm text-content-muted">
        No file selected
      </div>
    );
  }

  if (isLoadingFiles && !fileData) {
    return (
      <div className="flex h-1/2 grow items-center justify-center rounded-box border border-line bg-base-100">
        <div className="loading size-8 loading-spinner text-content-muted"></div>
      </div>
    );
  }

  if (!fileData) {
    return (
      <div className="grow rounded-box border border-line bg-base-100 py-4 text-center text-sm text-content-muted">
        File not found
      </div>
    );
  }

  return (
    <div className="flex grow flex-col overflow-x-hidden overflow-y-auto rounded-box border border-line bg-base-100 p-panel">
      {!detailsOnly && (
        <div className="relative flex min-h-25 grow items-center justify-center overflow-hidden rounded-thumbnail bg-base-200">
          <FileViewer
            fileId={activeFileId}
            fileData={fileData}
            autoActivate={false}
            isPreview={true}
          />

          {/* Error overlay */}
          {hasError && (
            <div className="absolute inset-0 flex items-center justify-center bg-red-500/10">
              <div className="text-red-400">Failed to load file</div>
            </div>
          )}
        </div>
      )}

      {!detailsOnly && (
        <div className="mt-2 flex h-8 shrink-0 items-center gap-2">
          <h3 className="min-w-0 flex-1 truncate text-sm font-semibold">
            {getTitle(fileData)}
          </h3>
          {favourite && (
            <FileRating
              rating={favourite}
              readOnly={updatingServices.has(favourite.serviceKey)}
              isLoading={updatingServices.has(favourite.serviceKey)}
              onChange={(value) =>
                handleRatingChange(favourite.serviceKey, value)
              }
            />
          )}
          <button
            type="button"
            className="flex size-8 shrink-0 items-center justify-center rounded-field text-content-soft hover:bg-hover hover:text-base-content [&_svg]:size-4.5"
            title={archiveLabel}
            aria-label={archiveLabel}
            onClick={handleArchive}
          >
            {fileData.is_inbox ? <ArchiveIcon /> : <ArchiveRestoreIcon />}
          </button>
        </div>
      )}

      <div className={`flex-none text-xs ${detailsOnly ? "" : "mt-1"}`}>
        <dl className="grid grid-cols-2 gap-x-3 gap-y-2 leading-4">
          <div className="min-w-0">
            <dt className="text-content-muted">Dimensions</dt>
            <dd className="font-mono wrap-anywhere text-base-content">
              {fileData.width} × {fileData.height}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-content-muted">Size</dt>
            <dd className="font-mono wrap-anywhere text-base-content">
              {formatFileSize(fileData.size)}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-content-muted">Type</dt>
            <dd className="font-mono wrap-anywhere text-base-content">
              {fileData.mime}
            </dd>
          </div>
          {fileData.duration && (
            <div className="min-w-0">
              <dt className="text-content-muted">Duration</dt>
              <dd className="font-mono wrap-anywhere text-base-content">
                {formatDuration(Math.ceil(fileData.duration / 1000))}
              </dd>
            </div>
          )}
          <div className="min-w-0">
            <dt className="text-content-muted">Status</dt>
            <dd className="font-mono wrap-anywhere text-base-content">
              {fileData.is_deleted
                ? "Deleted"
                : fileData.is_trashed
                  ? "Trashed"
                  : fileData.is_inbox
                    ? "Inbox"
                    : "Archived"}
            </dd>
          </div>
          {domains.length > 0 && (
            <div className="col-span-2 min-w-0">
              <dt className="text-content-muted">Domains</dt>
              <dd className="font-mono wrap-anywhere text-base-content">
                {domains.map((domain, index) => {
                  const formattedTime =
                    domain.timeImported !== undefined
                      ? formatTimestampFull(domain.timeImported)
                      : "";
                  const timeLabel =
                    domain.type === ServiceType.LOCAL_FILE_TRASH_DOMAIN
                      ? "Trashed"
                      : "Imported";
                  return (
                    <React.Fragment key={domain.serviceKey}>
                      {index > 0 && ", "}
                      <span
                        title={
                          formattedTime
                            ? `${timeLabel}: ${formattedTime}`
                            : undefined
                        }
                      >
                        {domain.name}
                      </span>
                    </React.Fragment>
                  );
                })}
              </dd>
            </div>
          )}
          {(
            [
              ["Imported", timeImported],
              ["Modified", fileData.time_modified],
              ["Archived", fileData.time_archived],
            ] as const
          ).map(([label, timestamp]) => {
            if (timestamp == null) {
              return null;
            }
            const formatted = formatTimestamp(timestamp);
            if (!formatted) {
              return null;
            }
            return (
              <div className="min-w-0" key={label}>
                <dt className="text-content-muted">{label}</dt>
                <dd
                  className="font-mono wrap-anywhere text-base-content"
                  title={formatTimestampFull(timestamp) || undefined}
                >
                  {formatted}
                </dd>
              </div>
            );
          })}
        </dl>

        {/* Ratings section */}
        {listedRatings.length > 0 && (
          <>
            <div className="my-2 border-t border-line"></div>
            <div className="file-preview-ratings-list">
              {listedRatings.map((rating) => (
                <div
                  className="mb-1 flex items-center justify-between"
                  key={rating.serviceKey}
                >
                  <span className="text-xs text-content-muted">
                    {rating.serviceName}
                  </span>

                  <FileRating
                    rating={rating}
                    readOnly={updatingServices.has(rating.serviceKey)}
                    isLoading={updatingServices.has(rating.serviceKey)}
                    onChange={(value) =>
                      handleRatingChange(rating.serviceKey, value)
                    }
                  />
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default FilePreview;
