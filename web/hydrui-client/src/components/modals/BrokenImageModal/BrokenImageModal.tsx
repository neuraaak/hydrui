import ModalBackdrop from "@/components/widgets/ModalBackdrop/ModalBackdrop";
import { FocusTrap } from "focus-trap-react";
import React from "react";

import PushButton from "@/components/widgets/PushButton/PushButton";
import { NEW_ISSUE_URL } from "@/constants/links";
import { useShortcut } from "@/hooks/useShortcut";

interface BrokenImageModalProps {
  onClose: () => void;
}

const BrokenImageModal: React.FC<BrokenImageModalProps> = ({ onClose }) => {
  useShortcut({
    Escape: onClose,
  });

  return (
    <FocusTrap focusTrapOptions={{ allowOutsideClick: true }}>
      <div className="modal-open modal z-60 overflow-y-auto">
        <ModalBackdrop onClick={onClose} />

        <div className="modal-box my-4 max-h-none w-[calc(100%-2rem)] max-w-md overflow-visible p-0">
          <div className="border-b border-base-300 p-4">
            <h3 className="text-lg font-semibold">Broken Image</h3>
          </div>

          <div className="p-4">
            <p className="mb-4 text-content-soft">
              The PSD viewer is experimental, and some files load or render
              improperly.
            </p>
            <p className="mb-4 text-content-soft">
              You can{" "}
              <a href={NEW_ISSUE_URL} rel="noreferrer" target="_blank">
                open an issue on GitHub
              </a>{" "}
              to describe the problem. Issues are public: only attach a file
              that you can share with everyone. Nothing is sent from here.
            </p>
          </div>

          <div className="flex justify-end gap-2 border-t border-base-300 p-4">
            <PushButton onClick={onClose} variant="secondary">
              Close
            </PushButton>
          </div>
        </div>
      </div>
    </FocusTrap>
  );
};

export default BrokenImageModal;
