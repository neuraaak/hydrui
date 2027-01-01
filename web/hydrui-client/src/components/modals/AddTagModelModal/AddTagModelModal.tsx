import ModalBackdrop from "@/components/widgets/ModalBackdrop/ModalBackdrop";
import { FocusTrap } from "focus-trap-react";
import React, { useCallback, useRef, useState } from "react";

import PushButton from "@/components/widgets/PushButton/PushButton";
import { useShortcut } from "@/hooks/useShortcut";
import { useModelMetaStore } from "@/store/modelMetaStore";
import { useToastActions } from "@/store/toastStore";

interface AddTagModelModalProps {
  onClose: () => void;
}

const AddTagModelModal: React.FC<AddTagModelModalProps> = ({ onClose }) => {
  useShortcut({
    Escape: onClose,
  });
  const {
    actions: { installTagModelFromUrl },
  } = useModelMetaStore();
  const { addToast, removeToast } = useToastActions();
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const install = useCallback(async () => {
    if (!inputRef.current) {
      return;
    }
    const url = inputRef.current.value;
    const toast = addToast("Installing tag model...", "info", {
      duration: false,
    });
    setIsLoading(true);
    try {
      await installTagModelFromUrl(url);
      addToast("Tag model successfully installed.", "success");
    } catch (e) {
      addToast(`Error installing tag model: ${e}`, "error");
    } finally {
      setIsLoading(false);
      removeToast(toast);
    }
    onClose();
  }, [addToast, installTagModelFromUrl, removeToast, onClose]);
  const handleInputKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (!inputRef.current) return;

      if (e.key === "Enter") {
        e.preventDefault();
        install();
      }
    },
    [install],
  );
  return (
    <FocusTrap focusTrapOptions={{ allowOutsideClick: true }}>
      <div className="modal-open modal z-55 overflow-y-auto">
        <ModalBackdrop onClick={onClose} />

        <div className="modal-box my-4 max-h-none w-[calc(100%-2rem)] max-w-md overflow-visible p-0">
          {/* Header */}
          <div className="border-b border-base-300 p-4">
            <h3 className="text-lg font-semibold">Install Model from URL</h3>
          </div>

          {/* Content */}
          <div className="p-4">
            <div className="flex gap-2">
              <input
                ref={inputRef}
                type="text"
                placeholder="Enter URL to info.json or metadata.json file..."
                className="input flex-1"
                disabled={isLoading}
                onKeyDown={handleInputKeyDown}
              />
            </div>
          </div>

          {/* Footer */}
          <div className="flex justify-end gap-2 border-t border-base-300 p-4">
            <PushButton
              onClick={onClose}
              variant="secondary"
              disabled={isLoading}
            >
              Cancel
            </PushButton>
            <PushButton
              onClick={install}
              variant="primary"
              disabled={isLoading}
            >
              Add
            </PushButton>
          </div>
        </div>
      </div>
    </FocusTrap>
  );
};

export default AddTagModelModal;
