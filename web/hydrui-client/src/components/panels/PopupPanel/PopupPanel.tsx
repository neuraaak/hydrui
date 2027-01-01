import {
  AppWindowIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CircleAlertIcon,
  XIcon,
} from "lucide-react";
import React, { useEffect } from "react";

import { JobStatus } from "@/api/types";
import { client } from "@/store/apiStore";
import { usePageActions, usePageStore } from "@/store/pageStore";
import { usePopupStore } from "@/store/popupStore";

// Format relative time
const formatRelativeTime = (timestamp: number) => {
  const seconds = Math.floor(Date.now() / 1000 - timestamp);
  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
};

const PopupPanel: React.FC = () => {
  const {
    jobs,
    isCollapsed,
    hasUnread,
    error,
    actions: {
      setCollapsed,
      setHasUnread,
      dismissJob,
      fetchJobs,
      startPolling,
      stopPolling,
    },
  } = usePopupStore();

  const { addVirtualPage, updateVirtualPage, setPage } = usePageActions();
  const virtualPages = usePageStore((state) => state.virtualPages);

  // Initial fetch and polling setup
  useEffect(() => {
    // Initial fetch
    fetchJobs();

    // Start polling
    startPolling();

    // Cleanup on unmount
    return () => {
      stopPolling();
    };
  }, [fetchJobs, startPolling, stopPolling]);

  const handleExpand = () => {
    setCollapsed(false);
    setHasUnread(false);
  };

  const handleOpenInTab = async (job: JobStatus) => {
    if (!job.files?.hashes?.length) return;

    // Get file IDs for hashes
    const fileIds = (
      await client.getFileIdsByHashes(job.files.hashes)
    ).metadata.map((file) => file.file_id);

    // Create a unique key for the virtual page
    const pageKey = `job-${job.key}`;

    // Check if the page already exists
    if (virtualPages[pageKey]) {
      // Update existing page with new files
      await updateVirtualPage(pageKey, {
        fileIds,
      });
    } else {
      // Add new virtual page
      addVirtualPage(pageKey, {
        name: job.files.label || "Job Results",
        fileIds,
      });
    }
    await setPage(pageKey, "virtual");
  };

  if (isCollapsed) {
    return (
      <button
        onClick={handleExpand}
        className={`fixed right-4 bottom-14 max-xl:[body:has([data-selection-actions])_&]:bottom-32 max-sm:bottom-29 max-sm:[body:has([data-selection-actions])_&]:bottom-47 flex items-center gap-2 rounded-box px-3 py-2 text-sm opacity-50 transition-opacity hover:opacity-100 ${
          error
            ? "bg-error text-white"
            : hasUnread
              ? "bg-primary text-primary-content"
              : "bg-base-300"
        }`}
      >
        {error ? (
          <CircleAlertIcon className="size-4" />
        ) : (
          <ChevronUpIcon className="size-4" />
        )}
        <span>{error ? "Connection Error" : "Show Messages"}</span>
        {hasUnread && !error && (
          <span className="size-2 animate-pulse rounded-full bg-primary-text" />
        )}
      </button>
    );
  }

  return (
    <div className="fixed right-4 bottom-14 max-sm:bottom-29 flex max-h-[60vh] w-96 flex-col rounded-box border border-base-300 bg-base-100 shadow-popup">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-base-300 p-2">
        <h3 className="text-sm font-semibold text-content-soft">
          {error ? (
            <span className="flex items-center gap-2 text-red-400">
              <CircleAlertIcon className="size-4" />
              Connection Error
            </span>
          ) : (
            "Messages"
          )}
        </h3>
        <button
          onClick={() => setCollapsed(true)}
          className="text-content-muted hover:text-base-content"
          title="Collapse"
        >
          <ChevronDownIcon className="size-4" />
        </button>
      </div>

      {/* Content */}
      <div className="flex min-h-25 flex-1 flex-col gap-2 overflow-y-auto p-2">
        {error ? (
          <div className="py-4 text-center text-sm text-red-400">
            {error}
            <div className="mt-1 text-center text-xs text-content-muted">
              Will retry in a few seconds...
            </div>
          </div>
        ) : jobs.length === 0 ? (
          <div className="py-4 text-center text-sm text-content-muted">
            No active jobs
          </div>
        ) : (
          jobs.map((job) => (
            <div
              key={job.key}
              className={`relative rounded-field bg-base-300 p-2 text-sm ${job.had_error ? "border border-red-500" : ""}`}
            >
              <div className="flex flex-col gap-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="grow font-medium">
                    {job.files?.label || "Job"}
                    {job.is_paused && " (Paused)"}
                    {job.is_cancelled && " (Cancelled)"}
                  </div>
                  <div className="flex items-center gap-1 text-content-muted">
                    <span className="text-xs whitespace-nowrap">
                      {formatRelativeTime(job.creation_time)}
                    </span>
                    {job.is_done && (
                      <>
                        {job.files && job.files.hashes && (
                          <button
                            onClick={() => handleOpenInTab(job)}
                            className="text-content-muted hover:text-base-content"
                            title="Open in new tab"
                          >
                            <AppWindowIcon className="size-4" />
                          </button>
                        )}
                        <button
                          onClick={() => dismissJob(job.key)}
                          className="text-content-muted hover:text-base-content"
                          title="Dismiss"
                        >
                          <XIcon className="size-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
                <div className="text-xs text-content-soft">
                  {job.nice_string ||
                    (job.had_error
                      ? "Job failed"
                      : job.is_done
                        ? "Complete"
                        : "In progress...")}
                </div>
                {job.files && job.files.hashes && (
                  <div className="text-xs text-content-muted">
                    {job.files.hashes.length} file
                    {job.files.hashes.length !== 1 ? "s" : ""}
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default PopupPanel;
