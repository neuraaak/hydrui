import { FocusTrap } from "focus-trap-react";
import React from "react";

import PushButton from "@/components/widgets/PushButton/PushButton";
import { NEW_ISSUE_URL } from "@/constants/links";
import { useShortcut } from "@/hooks/useShortcut";

import "./index.css";

interface BrokenImageModalProps {
  onClose: () => void;
}

const BrokenImageModal: React.FC<BrokenImageModalProps> = ({ onClose }) => {
  useShortcut({
    Escape: onClose,
  });

  return (
    <FocusTrap focusTrapOptions={{ allowOutsideClick: true }}>
      <div className="broken-image-modal-container">
        <div className="broken-image-modal-wrapper">
          <div className="broken-image-modal-backdrop" onClick={onClose} />

          <div className="broken-image-modal-content">
            <div className="broken-image-modal-header">
              <h3 className="broken-image-modal-title">Broken Image</h3>
            </div>

            <div className="broken-image-modal-body">
              <p className="broken-image-modal-message">
                The PSD viewer is experimental, and some files load or render
                improperly.
              </p>
              <p className="broken-image-modal-message">
                You can{" "}
                <a href={NEW_ISSUE_URL} rel="noreferrer" target="_blank">
                  open an issue on GitHub
                </a>{" "}
                to describe the problem. Issues are public: only attach a file
                that you can share with everyone. Nothing is sent from here.
              </p>
            </div>

            <div className="broken-image-modal-footer">
              <PushButton onClick={onClose} variant="secondary">
                Close
              </PushButton>
            </div>
          </div>
        </div>
      </div>
    </FocusTrap>
  );
};

export default BrokenImageModal;
