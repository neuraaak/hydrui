import ModalBackdrop from "@/components/widgets/ModalBackdrop/ModalBackdrop";
import { FocusTrap } from "focus-trap-react";
import React, { useCallback, useRef, useState } from "react";

import ConfirmModal from "@/components/modals/ConfirmModal/ConfirmModal";
import PushButton from "@/components/widgets/PushButton/PushButton";
import { useShortcut } from "@/hooks/useShortcut";

interface EditNoteProps {
  name: string;
  text: string;
  isNew: boolean;
  onSave: (name: string, text: string) => void;
  onCancel: () => void;
}

const EditNoteModal: React.FC<EditNoteProps> = ({
  name,
  text,
  isNew,
  onSave,
  onCancel,
}) => {
  const [showDiscardModal, setShowDiscardModal] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const saveNote = useCallback(() => {
    if (!textareaRef.current) {
      return;
    }
    onSave(name, textareaRef.current.value);
  }, [name, onSave]);
  const handleClose = useCallback(() => {
    if (!textareaRef.current) {
      return;
    }
    if (isNew || textareaRef.current.value !== text) {
      setShowDiscardModal(true);
    } else {
      onCancel();
    }
  }, [isNew, onCancel, text]);
  useShortcut({
    Escape: handleClose,
  });
  return (
    <FocusTrap focusTrapOptions={{ allowOutsideClick: true }}>
      <div className="modal-open modal z-60 overflow-y-auto">
        <ModalBackdrop onClick={handleClose} />
        <div className="modal-box my-4 max-h-none w-[calc(100%-2rem)] max-w-md overflow-visible p-0">
          {/* Header */}
          <div className="border-b border-base-300 p-4">
            <h3 className="text-lg font-semibold">Edit Note ({name})</h3>
          </div>
          {/* Content */}
          <div className="p-4">
            <textarea
              className="textarea h-75 w-full"
              defaultValue={text}
              ref={textareaRef}
            />
          </div>
          {/* Footer */}
          <div className="flex justify-end gap-2 border-t border-base-300 p-4">
            <PushButton onClick={handleClose} variant="secondary">
              Cancel
            </PushButton>
            <PushButton onClick={saveNote} variant="primary">
              Save
            </PushButton>
          </div>
        </div>

        {/* Discard changes modal */}
        {showDiscardModal && (
          <ConfirmModal
            title="Discard Changes"
            message="You have unsaved changes. Are you sure you want to discard them?"
            confirmLabel="Discard"
            cancelLabel="Keep Editing"
            onConfirm={onCancel}
            onCancel={() => setShowDiscardModal(false)}
          />
        )}
      </div>
    </FocusTrap>
  );
};

export default EditNoteModal;
