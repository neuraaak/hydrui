import ModalBackdrop from "@/components/widgets/ModalBackdrop/ModalBackdrop";
import { FocusTrap } from "focus-trap-react";
import React from "react";

import PushButton from "@/components/widgets/PushButton/PushButton";
import { useShortcut } from "@/hooks/useShortcut";

interface ConfirmModalProps {
  title: string;
  message: string;
  confirmLabel: React.ReactNode;
  cancelLabel: React.ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
}

const ConfirmModal: React.FC<ConfirmModalProps> = ({
  title,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}) => {
  useShortcut({
    Escape: onCancel,
  });

  return (
    <FocusTrap focusTrapOptions={{ allowOutsideClick: true }}>
      <div className="modal-open modal z-60 overflow-y-auto">
        <ModalBackdrop onClick={onCancel} />

        <div className="modal-box my-4 max-h-none w-[calc(100%-2rem)] max-w-md overflow-visible p-0">
          {/* Header */}
          <div className="border-b border-base-300 p-4">
            <h3 className="text-lg font-semibold">{title}</h3>
          </div>

          {/* Content */}
          <div className="p-4">
            <p className="text-content-soft">{message}</p>
          </div>

          {/* Footer */}
          <div className="flex justify-end gap-2 border-t border-base-300 p-4">
            <PushButton onClick={onCancel} variant="secondary">
              {cancelLabel}
            </PushButton>
            <PushButton onClick={onConfirm} variant="primary">
              {confirmLabel}
            </PushButton>
          </div>
        </div>
      </div>
    </FocusTrap>
  );
};

export default ConfirmModal;
