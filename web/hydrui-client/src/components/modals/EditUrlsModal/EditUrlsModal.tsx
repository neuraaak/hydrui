import ModalBackdrop from "@/components/widgets/ModalBackdrop/ModalBackdrop";
import { MinusIcon, PlusIcon, XIcon } from "lucide-react";
import { FocusTrap } from "focus-trap-react";
import React, { useCallback, useEffect, useRef, useState } from "react";

import { FileMetadata } from "@/api/types";
import ConfirmModal from "@/components/modals/ConfirmModal/ConfirmModal";
import PushButton from "@/components/widgets/PushButton/PushButton";
import { useShortcut } from "@/hooks/useShortcut";
import { client } from "@/store/apiStore";
import { usePageActions } from "@/store/pageStore";

interface EditUrlsModalProps {
  files: FileMetadata[];
  onClose: () => void;
}

interface UrlCount {
  value: string;
  count: number;
  total: number;
}

type UrlMap = Map<string, UrlCount>;

type TabType = "edit" | "summary";

const EditUrlsModal: React.FC<EditUrlsModalProps> = ({ files, onClose }) => {
  const { refreshFileMetadata } = usePageActions();
  const [activeTab, setActiveTab] = useState<TabType>("edit");
  const [initialCounts, setInitialCounts] = useState<UrlMap>(new Map());
  const [urlCounts, setUrlCounts] = useState<UrlCount[]>([]);
  const [urlsToAdd, setUrlsToAdd] = useState<Set<string>>(new Set());
  const [urlsToRemove, setUrlsToRemove] = useState<Set<string>>(new Set());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDiscardModal, setShowDiscardModal] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Calculate initial URL counts
  useEffect(() => {
    const urlCountMap: Map<string, UrlCount> = new Map();

    for (const file of files) {
      if (!file.known_urls) continue;

      for (const url of file.known_urls) {
        const current = urlCountMap.get(url) ?? {
          count: 0,
          total: files.length,
          value: url,
        };

        urlCountMap.set(url, {
          ...current,
          count: current.count + 1,
        });
      }
    }

    setInitialCounts(urlCountMap);
  }, [files]);

  useEffect(() => {
    // Make a deep copy of the initial counts
    const urlCountMap: UrlMap = new Map(initialCounts);

    for (const url of urlsToAdd) {
      urlCountMap.set(url, {
        count: files.length,
        total: files.length,
        value: url,
      });
    }

    for (const url of urlsToRemove) {
      urlCountMap.delete(url);
    }

    // Convert to sorted arrays
    const sortedCounts: UrlCount[] = Array.from(urlCountMap.values())
      .map(({ value, count, total }) => ({ value, count, total }))
      .sort((a, b) => b.count - a.count);

    setUrlCounts(sortedCounts);
  }, [initialCounts, urlsToAdd, urlsToRemove, files.length]);

  // Handle URL actions
  const handleAddUrl = useCallback(
    (url: string) => {
      if (url.trim() === "") return;

      const initialCount = initialCounts.get(url);
      if (urlsToRemove.has(url)) {
        setUrlsToRemove((prev) => {
          const newSet = new Set(prev);
          newSet.delete(url);
          return newSet;
        });
      } else if (
        !urlsToAdd.has(url) &&
        (initialCount === undefined || initialCount.count < files.length)
      ) {
        setUrlsToAdd((prev) => {
          const newSet = new Set(prev);
          newSet.add(url);
          return newSet;
        });
      }
    },
    [initialCounts, urlsToRemove, urlsToAdd, files.length],
  );

  const handleRemoveUrl = useCallback(
    (url: string) => {
      if (urlsToAdd.has(url)) {
        setUrlsToAdd((prev) => {
          const newSet = new Set(prev);
          newSet.delete(url);
          return newSet;
        });
      } else {
        setUrlsToRemove((prev) => {
          const newSet = new Set(prev);
          newSet.add(url);
          return newSet;
        });
      }
    },
    [setUrlsToRemove, setUrlsToAdd, urlsToAdd],
  );

  // Handle form submission
  const handleSubmit = useCallback(async () => {
    if (urlsToAdd.size === 0 && urlsToRemove.size === 0) {
      onClose();
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      // Apply all changes at once
      await client.associateUrl({
        file_ids: files.map((f) => f.file_id),
        urls_to_add: Array.from(urlsToAdd),
        urls_to_delete: Array.from(urlsToRemove),
        normalise_urls: true,
      });

      // Refresh metadata for all affected files
      await refreshFileMetadata(files.map((f) => f.file_id));

      onClose();
    } catch (error) {
      console.error("Failed to update URLs:", error);
      setError(
        error instanceof Error ? error.message : "Failed to update URLs",
      );
      setIsSubmitting(false);
    }
  }, [urlsToAdd, urlsToRemove, files, onClose, refreshFileMetadata]);

  const handleInputKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (!inputRef.current) return;

      if (e.key === "Enter") {
        e.preventDefault();
        handleAddUrl(inputRef.current.value);
        inputRef.current.value = "";
      }
    },
    [handleAddUrl],
  );

  const handleClose = useCallback(() => {
    if (urlsToAdd.size > 0 || urlsToRemove.size > 0) {
      setShowDiscardModal(true);
    } else {
      onClose();
    }
  }, [onClose, urlsToAdd.size, urlsToRemove.size]);

  useShortcut({
    Escape: handleClose,
  });

  return (
    <FocusTrap focusTrapOptions={{ allowOutsideClick: true }}>
      <div className="modal-open modal z-50">
        <ModalBackdrop onClick={handleClose} />

        <div className="modal-box flex h-[90vh] w-[calc(100%-2rem)] max-w-4xl flex-col p-0">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-base-300 p-4">
            <h2 className="text-lg font-semibold text-base-content">
              Edit URLs ({files.length} file{files.length !== 1 ? "s" : ""})
            </h2>
            <button
              onClick={() => {
                if (urlsToAdd.size > 0 || urlsToRemove.size > 0) {
                  setShowDiscardModal(true);
                } else {
                  onClose();
                }
              }}
              className="btn btn-square btn-ghost text-content-muted btn-sm hover:text-base-content"
            >
              <XIcon className="size-5" />
            </button>
          </div>

          {/* Tabs */}
          <div className="border-b border-base-300">
            <div className="tabs-border tabs">
              <button
                onClick={() => setActiveTab("edit")}
                className={`tab font-medium ${
                  activeTab === "edit"
                    ? "tab-active text-primary-text"
                    : "text-content-muted"
                }`}
              >
                Edit URLs
              </button>
              <button
                onClick={() => setActiveTab("summary")}
                className={`tab font-medium ${
                  activeTab === "summary"
                    ? "tab-active text-primary-text"
                    : "text-content-muted"
                }`}
              >
                Summary
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex flex-1 flex-col gap-4 overflow-hidden p-4">
            {activeTab === "edit" ? (
              <>
                {/* URL input */}
                <div className="flex gap-2">
                  <input
                    ref={inputRef}
                    type="text"
                    placeholder="Enter a URL..."
                    className="input flex-1"
                    disabled={isSubmitting}
                    onKeyDown={handleInputKeyDown}
                  />
                </div>
                {/* URL list */}
                <div className="flex-1 overflow-y-auto">
                  {urlCounts.length === 0 ? (
                    <div className="py-4 text-center text-content-muted">
                      No URLs
                    </div>
                  ) : (
                    <div className="flex flex-col gap-1">
                      {urlCounts.map((url) => {
                        return (
                          <div
                            key={url.value}
                            className={`flex items-center justify-between rounded-field px-2 py-1 hover:bg-base-300 ${
                              urlsToAdd.has(url.value)
                                ? "bg-emerald-900/20"
                                : urlsToRemove.has(url.value)
                                  ? "bg-red-900/20"
                                  : ""
                            }`}
                          >
                            <div className="flex-1 truncate">
                              <a
                                href={url.value}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-primary-text no-underline hover:underline"
                              >
                                {url.value}
                              </a>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm text-content-muted">
                                {url.count}/{url.total}
                              </span>
                              {url.count < url.total && (
                                <button
                                  onClick={() => handleAddUrl(url.value)}
                                  className="size-6 p-1 text-content-muted hover:text-green-400"
                                  title="Add to all files"
                                >
                                  <PlusIcon className="h-4 w-4" />
                                </button>
                              )}
                              {url.count > 0 && (
                                <button
                                  onClick={() => handleRemoveUrl(url.value)}
                                  className="size-6 p-1 text-content-muted hover:text-red-400"
                                  title="Remove from all files"
                                >
                                  <MinusIcon className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            ) : (
              /* Summary tab */
              <div className="flex-1 overflow-y-auto">
                {urlsToAdd.size + urlsToRemove.size === 0 ? (
                  <div className="py-4 text-center text-content-muted">
                    No pending changes
                  </div>
                ) : (
                  <div className="flex flex-col gap-6">
                    {urlsToAdd.size > 0 && (
                      <div className="flex flex-col gap-2">
                        <h4 className="text-sm font-medium text-green-400">
                          Adding:
                        </h4>
                        <div className="flex flex-col gap-2">
                          {Array.from(urlsToAdd).map((url) => (
                            <div
                              key={url}
                              className="rounded-field bg-emerald-900/20 px-2 py-1"
                            >
                              <a
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-primary-text no-underline hover:underline"
                              >
                                {url}
                              </a>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {urlsToRemove.size > 0 && (
                      <div className="flex flex-col gap-2">
                        <h4 className="text-sm font-medium text-red-400">
                          Removing:
                        </h4>
                        <div className="flex flex-col gap-2">
                          {Array.from(urlsToRemove).map((url) => (
                            <div
                              key={url}
                              className="rounded-field bg-red-900/20 px-2 py-1"
                            >
                              <a
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-primary-text no-underline hover:underline"
                              >
                                {url}
                              </a>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-base-300 p-4">
            <div className="flex items-center justify-between">
              {error ? (
                <div className="text-sm text-red-400">{error}</div>
              ) : (
                <div className="text-sm text-content-muted">
                  {urlsToAdd.size + urlsToRemove.size} pending change
                  {urlsToAdd.size + urlsToRemove.size !== 1 ? "s" : ""}
                </div>
              )}

              <div className="flex gap-2">
                <PushButton
                  onClick={handleClose}
                  variant="secondary"
                  disabled={isSubmitting}
                >
                  Cancel
                </PushButton>
                <PushButton
                  onClick={handleSubmit}
                  disabled={
                    isSubmitting || urlsToAdd.size + urlsToRemove.size === 0
                  }
                  variant="primary"
                >
                  {isSubmitting ? (
                    <span className="flex items-center gap-2">
                      <div className="loading size-4 loading-spinner" />
                      Saving...
                    </span>
                  ) : (
                    "Save Changes"
                  )}
                </PushButton>
              </div>
            </div>
          </div>
        </div>

        {/* Discard changes modal */}
        {showDiscardModal && (
          <ConfirmModal
            title="Discard Changes"
            message="You have unsaved changes. Are you sure you want to discard them?"
            confirmLabel="Discard"
            cancelLabel="Keep Editing"
            onConfirm={onClose}
            onCancel={() => setShowDiscardModal(false)}
          />
        )}
      </div>
    </FocusTrap>
  );
};

export default EditUrlsModal;
