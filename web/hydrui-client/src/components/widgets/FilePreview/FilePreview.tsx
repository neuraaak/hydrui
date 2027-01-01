import React, { useEffect, useMemo, useState } from "react";

import FileRating from "@/components/widgets/FileRating/FileRating";
import FileViewer from "@/components/widgets/FileViewer/FileViewer";
import { ServiceType } from "@/constants/services";
import { useFileRatings } from "@/hooks/useFileRatings";
import { usePageStore } from "@/store/pageStore";
import { useServices } from "@/store/servicesStore";
import { useToastStore } from "@/store/toastStore";
import {
  formatDuration,
  formatFileSize,
  formatTimestamp,
  formatTimestampFull,
} from "@/utils/format";
import { saveRating } from "@/utils/saveRating";

import { getFileDomains, getFileTimeImported } from "./fileMetadata";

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
  const { ratings } = useFileRatings(fileData || null);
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

  if (!activeFileId) {
    return (
      <div className="grow rounded-box bg-base-100 py-4 text-center text-sm text-content-muted">
        No file selected
      </div>
    );
  }

  if (isLoadingFiles && !fileData) {
    return (
      <div className="flex h-1/2 grow items-center justify-center rounded-box bg-base-100">
        <div className="loading size-8 loading-spinner text-content-muted"></div>
      </div>
    );
  }

  if (!fileData) {
    return (
      <div className="grow rounded-box bg-base-100 py-4 text-center text-sm text-content-muted">
        File not found
      </div>
    );
  }

  return (
    <div className="flex grow flex-col overflow-x-hidden overflow-y-auto rounded-box bg-base-100 p-panel">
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

      <div className={`flex-none text-xs ${detailsOnly ? "" : "mt-panel"}`}>
        <div className="mb-1 flex justify-between gap-2 leading-4">
          <span className="shrink-0 text-content-muted">Dimensions</span>
          <span className="min-w-0 text-right wrap-anywhere text-base-content">
            {fileData.width} × {fileData.height}
          </span>
        </div>
        <div className="mb-1 flex justify-between gap-2 leading-4">
          <span className="shrink-0 text-content-muted">Size</span>
          <span className="min-w-0 text-right wrap-anywhere text-base-content">
            {formatFileSize(fileData.size)}
          </span>
        </div>
        <div className="mb-1 flex justify-between gap-2 leading-4">
          <span className="shrink-0 text-content-muted">Type</span>
          <span className="min-w-0 text-right wrap-anywhere text-base-content">
            {fileData.mime}
          </span>
        </div>
        {fileData.duration && (
          <div className="mb-1 flex justify-between gap-2 leading-4">
            <span className="shrink-0 text-content-muted">Duration</span>
            <span className="min-w-0 text-right wrap-anywhere text-base-content">
              {formatDuration(Math.ceil(fileData.duration / 1000))}
            </span>
          </div>
        )}
        <div className="mb-1 flex justify-between gap-2 leading-4">
          <span className="shrink-0 text-content-muted">Status</span>
          <span className="min-w-0 text-right wrap-anywhere text-base-content">
            {fileData.is_deleted
              ? "Deleted"
              : fileData.is_trashed
                ? "Trashed"
                : fileData.is_inbox
                  ? "Inbox"
                  : "Archived"}
          </span>
        </div>
        {domains.length > 0 && (
          <div className="mb-1 flex justify-between gap-2 leading-4">
            <span className="shrink-0 text-content-muted">Domains</span>
            <span className="min-w-0 text-right wrap-anywhere text-base-content">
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
            </span>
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
            <div
              className="mb-1 flex justify-between gap-2 leading-4"
              key={label}
            >
              <span className="shrink-0 text-content-muted">{label}</span>
              <span
                className="min-w-0 text-right wrap-anywhere text-base-content"
                title={formatTimestampFull(timestamp) || undefined}
              >
                {formatted}
              </span>
            </div>
          );
        })}

        {/* Ratings section */}
        {ratings.length > 0 && (
          <>
            <div className="my-2 border-t border-line"></div>
            <div className="file-preview-ratings-list">
              {ratings.map((rating) => (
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
