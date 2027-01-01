import ModalBackdrop from "@/components/widgets/ModalBackdrop/ModalBackdrop";
import { MinusIcon, SquarePenIcon, XIcon } from "lucide-react";
import { FocusTrap } from "focus-trap-react";
import React, { useCallback, useEffect, useRef, useState } from "react";

import { FileMetadata } from "@/api/types";
import ConfirmModal from "@/components/modals/ConfirmModal/ConfirmModal";
import EditNoteModal from "@/components/modals/EditNoteModal/EditNoteModal";
import PushButton from "@/components/widgets/PushButton/PushButton";
import { useShortcut } from "@/hooks/useShortcut";
import { client } from "@/store/apiStore";
import { usePageActions } from "@/store/pageStore";

interface EditNotesModalProps {
  file: FileMetadata;
  onClose: () => void;
}

type NoteMap = Map<string, string>;

type TabType = "edit" | "summary";

const EditNotesModal: React.FC<EditNotesModalProps> = ({ file, onClose }) => {
  const { refreshFileMetadata } = usePageActions();
  const [activeTab, setActiveTab] = useState<TabType>("edit");
  const [initialNotes, setInitialNotes] = useState<NoteMap>(new Map());
  const [notes, setNotes] = useState<[string, string][]>([]);
  const [notesToAdd, setNotesToAdd] = useState<NoteMap>(new Map());
  const [notesToEdit, setNotesToEdit] = useState<NoteMap>(new Map());
  const [notesToRemove, setNotesToRemove] = useState<Set<string>>(new Set());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDiscardModal, setShowDiscardModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editName, setEditName] = useState("");
  const [editText, setEditText] = useState("");
  const [editIsNew, setEditIsNew] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!file.notes) return;
    const noteEntries = Object.entries(file.notes);
    setNotes(noteEntries);
    setInitialNotes(new Map(noteEntries));
  }, [file]);

  // Handle actions
  const handleAddNote = useCallback(
    (name: string, text: string) => {
      if (initialNotes.has(name)) {
        if (notesToRemove.has(name)) {
          setNotesToRemove((prev) => {
            const newSet = new Set(prev);
            newSet.delete(name);
            return newSet;
          });
        }
        if (initialNotes.get(name) !== text) {
          setNotesToEdit((prev) => {
            const newMap = new Map(prev);
            newMap.set(name, text);
            return newMap;
          });
        }
      } else {
        setNotesToAdd((prev) => {
          const newMap = new Map(prev);
          newMap.set(name, text);
          return newMap;
        });
      }
      setNotes((prev) => {
        const newNotes = [...prev];
        const noteIndex = prev.findIndex(([noteName]) => noteName === name);
        if (noteIndex !== -1 && newNotes[noteIndex]) {
          newNotes[noteIndex][1] = text;
        } else {
          newNotes.push([name, text]);
        }
        return newNotes;
      });
    },
    [initialNotes, notesToRemove],
  );

  const handleRemoveNote = useCallback(
    (name: string) => {
      if (initialNotes.has(name)) {
        setNotesToRemove((prev) => {
          const newSet = new Set(prev);
          newSet.add(name);
          return newSet;
        });
      } else {
        setNotesToAdd((prev) => {
          const newMap = new Map(prev);
          newMap.delete(name);
          return newMap;
        });
        setNotesToEdit((prev) => {
          const newMap = new Map(prev);
          newMap.delete(name);
          return newMap;
        });
      }
      setNotes((prev) => {
        return prev.filter(([noteName]) => noteName !== name);
      });
    },
    [initialNotes],
  );

  // Handle form submission
  const handleSubmit = useCallback(async () => {
    if (
      notesToAdd.size === 0 &&
      notesToEdit.size === 0 &&
      notesToRemove.size === 0
    ) {
      onClose();
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      // First, remove notes that were removed.
      await client.deleteNotes({
        file_id: file.file_id,
        note_names: Array.from(notesToRemove),
      });

      // Next, add new notes and edit changed notes.
      await client.addNotes({
        file_id: file.file_id,
        notes: {
          ...Object.fromEntries(notesToAdd),
          ...Object.fromEntries(notesToEdit),
        },
        conflict_resolution: 0,
      });

      // Finally, refresh metadata for the affected files.
      await refreshFileMetadata([file.file_id]);

      onClose();
    } catch (error) {
      console.error("Failed to update notes:", error);
      setError(
        error instanceof Error ? error.message : "Failed to update notes",
      );
      setIsSubmitting(false);
    }
  }, [
    file.file_id,
    notesToEdit,
    notesToRemove,
    notesToAdd,
    onClose,
    refreshFileMetadata,
  ]);

  const editNote = useCallback((name: string, text: string, isNew: boolean) => {
    setEditName(name);
    setEditText(text);
    setEditIsNew(isNew);
    setShowEditModal(true);
  }, []);

  const handleInputKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (!inputRef.current) return;

      if (e.key === "Enter") {
        e.preventDefault();
        editNote(inputRef.current.value, "", true);
        inputRef.current.value = "";
      }
    },
    [editNote],
  );

  const handleClose = useCallback(() => {
    if (
      notesToAdd.size === 0 &&
      notesToEdit.size === 0 &&
      notesToRemove.size === 0
    ) {
      onClose();
    } else {
      setShowDiscardModal(true);
    }
  }, [onClose, notesToAdd.size, notesToEdit.size, notesToRemove.size]);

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
              Edit Notes
            </h2>
            <button
              onClick={handleClose}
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
                Edit Notes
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
                {/* Note name input */}
                <div className="flex gap-2">
                  <input
                    ref={inputRef}
                    type="text"
                    placeholder="Enter a note name..."
                    className="input flex-1"
                    disabled={isSubmitting}
                    onKeyDown={handleInputKeyDown}
                  />
                </div>
                {/* Note list */}
                <div className="flex-1 overflow-y-auto">
                  {notes.length === 0 ? (
                    <div className="py-4 text-center text-content-muted">
                      No notes
                    </div>
                  ) : (
                    <div className="flex flex-col gap-1">
                      {notes.map(([name, text]) => {
                        return (
                          <div
                            key={name}
                            className={`flex items-center justify-between rounded-field px-2 py-1 hover:bg-base-300 ${
                              notesToAdd.has(name)
                                ? "bg-emerald-900/20"
                                : notesToRemove.has(name)
                                  ? "bg-red-900/20"
                                  : notesToEdit.has(name)
                                    ? "bg-amber-900/20"
                                    : ""
                            }`}
                          >
                            <div className="flex-1 truncate">{name}</div>
                            <div className="edit-notes-modal-name-item-right">
                              <button
                                onClick={() => editNote(name, text, false)}
                                className="size-6 p-1 text-content-muted hover:text-green-400"
                                title="Add to all files"
                              >
                                <SquarePenIcon />
                              </button>
                              <button
                                onClick={() => handleRemoveNote(name)}
                                className="size-6 p-1 text-content-muted hover:text-red-400"
                                title="Remove from all files"
                              >
                                <MinusIcon />
                              </button>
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
                {notesToAdd.size + notesToRemove.size + notesToEdit.size ===
                0 ? (
                  <div className="py-4 text-center text-content-muted">
                    No pending changes
                  </div>
                ) : (
                  <div className="flex flex-col gap-6">
                    {notesToAdd.size > 0 && (
                      <div className="flex flex-col gap-2">
                        <h4 className="text-sm font-medium text-green-400">
                          Adding:
                        </h4>
                        <div className="flex flex-col gap-2">
                          {Array.from(notesToAdd).map(([name]) => (
                            <div
                              key={name}
                              className="rounded-field bg-emerald-900/20 px-2 py-1"
                            >
                              {name}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {notesToRemove.size > 0 && (
                      <div className="flex flex-col gap-2">
                        <h4 className="text-sm font-medium text-red-400">
                          Removing:
                        </h4>
                        <div className="flex flex-col gap-2">
                          {Array.from(notesToRemove).map((name) => (
                            <div
                              key={name}
                              className="rounded-field bg-red-900/20 px-2 py-1"
                            >
                              {name}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {notesToEdit.size > 0 && (
                      <div className="flex flex-col gap-2">
                        <h4 className="text-sm font-medium">Editing:</h4>
                        <div className="flex flex-col gap-2">
                          {Array.from(notesToEdit).map(([name]) => (
                            <div
                              key={name}
                              className="edit-notes-modal-change-item-edit"
                            >
                              {name}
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
                  {notesToAdd.size + notesToRemove.size + notesToEdit.size}{" "}
                  pending change
                  {notesToAdd.size + notesToRemove.size + notesToEdit.size !== 1
                    ? "s"
                    : ""}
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
                    isSubmitting ||
                    notesToAdd.size + notesToRemove.size + notesToEdit.size ===
                      0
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

        {/* Edit note modal */}
        {showEditModal && (
          <EditNoteModal
            name={editName}
            text={editText}
            isNew={editIsNew}
            onSave={(name, text) => {
              handleAddNote(name, text);
              setShowEditModal(false);
            }}
            onCancel={() => setShowEditModal(false)}
          />
        )}
      </div>
    </FocusTrap>
  );
};

export default EditNotesModal;
