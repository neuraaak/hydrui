/// <reference types="vite/client" />
import { XIcon } from "lucide-react";
import { FocusTrap } from "focus-trap-react";
import React from "react";
import { ErrorBoundary } from "react-error-boundary";

import PushButton from "@/components/widgets/PushButton/PushButton";
import { ORIGINAL_PROJECT_URL, REPOSITORY_URL } from "@/constants/links";
import { useShortcut } from "@/hooks/useShortcut";

import { SpinningCube } from "./SpinningCube";
import "./index.css";

interface AboutModalProps {
  onClose: () => void;
}

const AboutModal: React.FC<AboutModalProps> = ({ onClose }) => {
  useShortcut({
    Escape: onClose,
  });

  return (
    <FocusTrap focusTrapOptions={{ allowOutsideClick: true }}>
      <div className="about-modal-container">
        <div className="about-modal-wrapper">
          {/* Backdrop */}
          <div className="about-modal-backdrop" onClick={onClose} />

          {/* Modal */}
          <div className="about-modal-content">
            <div className="about-modal-cube-container">
              <ErrorBoundary fallback={<div className="w-[250px] h-[250px]" />}>
                <SpinningCube width={250} height={250} />
              </ErrorBoundary>
            </div>

            <div className="about-modal-content-wrapper">
              <div className="about-modal-header">
                <h2 className="about-modal-title">About Tucana</h2>
                <button
                  onClick={onClose}
                  className="about-modal-close-button"
                  aria-label="Close"
                >
                  <XIcon className="about-modal-close-icon" />
                </button>
              </div>

              <div className="about-modal-body">
                <p>Tucana is a web interface for the hydrus network.</p>

                <div className="about-modal-section">
                  <h3 className="about-modal-section-title">Version</h3>
                  <p className="about-modal-section-text">
                    {import.meta.env["VITE_TUCANA_VERSION"] ??
                      // Deprecated, to be removed in 2.0
                      import.meta.env["VITE_HYDRUI_VERSION"]}
                  </p>
                </div>

                <div className="about-modal-section">
                  <h3 className="about-modal-section-title">License</h3>
                  <p className="about-modal-section-text">ISC License</p>
                </div>

                <p>
                  <a
                    href={String(
                      new URL(
                        `thirdparty.html`,
                        new URL(import.meta.env.BASE_URL, document.URL),
                      ),
                    )}
                    rel="noreferrer"
                    target="_blank"
                  >
                    View third party licenses
                  </a>
                </p>

                <p>
                  <a href={REPOSITORY_URL} rel="noreferrer" target="_blank">
                    {REPOSITORY_URL}
                  </a>
                </p>

                <p>
                  A fork of{" "}
                  <a
                    href={ORIGINAL_PROJECT_URL}
                    rel="noreferrer"
                    target="_blank"
                  >
                    Hydrui
                  </a>
                  , created by jchv and the Hydrui contributors.
                </p>
              </div>
            </div>
            <div className="about-modal-footer">
              <PushButton onClick={onClose}>Thanks, Shitman!</PushButton>
            </div>
          </div>
        </div>
      </div>
    </FocusTrap>
  );
};

export default AboutModal;
