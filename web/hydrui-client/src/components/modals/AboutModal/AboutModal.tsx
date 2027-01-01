import ModalBackdrop from "@/components/widgets/ModalBackdrop/ModalBackdrop";
/// <reference types="vite/client" />
import { XIcon } from "lucide-react";
import { FocusTrap } from "focus-trap-react";
import React from "react";
import { ErrorBoundary } from "react-error-boundary";

import PushButton from "@/components/widgets/PushButton/PushButton";
import { ORIGINAL_PROJECT_URL, REPOSITORY_URL } from "@/constants/links";
import { useShortcut } from "@/hooks/useShortcut";

import { SpinningCube } from "./SpinningCube";

interface AboutModalProps {
  onClose: () => void;
}

const AboutModal: React.FC<AboutModalProps> = ({ onClose }) => {
  useShortcut({
    Escape: onClose,
  });

  return (
    <FocusTrap focusTrapOptions={{ allowOutsideClick: true }}>
      <div className="modal-open modal z-50 overflow-y-auto">
        {/* Backdrop */}
        <ModalBackdrop onClick={onClose} />

        {/* Modal */}
        <div className="modal-box w-[calc(100%-2rem)] max-w-lg overflow-hidden">
          <div className="pointer-events-none absolute -right-10 -bottom-10">
            <ErrorBoundary fallback={<div className="w-[250px] h-[250px]" />}>
              <SpinningCube width={250} height={250} />
            </ErrorBoundary>
          </div>

          <div className="relative">
            <div className="flex items-start justify-between">
              <h2 className="text-xl font-semibold text-base-content">
                About Tucana
              </h2>
              <button
                onClick={onClose}
                className="btn btn-square btn-ghost text-content-muted btn-sm hover:text-base-content"
                aria-label="Close"
              >
                <XIcon className="size-5" />
              </button>
            </div>

            <div className="mt-4 flex flex-col gap-4 text-content-soft">
              <p>Tucana is a web interface for the hydrus network.</p>

              <div className="about-modal-section">
                <h3 className="mb-2 text-lg font-medium text-base-content">
                  Version
                </h3>
                <p className="text-content-muted">
                  {import.meta.env["VITE_TUCANA_VERSION"] ??
                    // Deprecated, to be removed in 2.0
                    import.meta.env["VITE_HYDRUI_VERSION"]}
                </p>
              </div>

              <div className="about-modal-section">
                <h3 className="mb-2 text-lg font-medium text-base-content">
                  License
                </h3>
                <p className="text-content-muted">ISC License</p>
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
                <a href={ORIGINAL_PROJECT_URL} rel="noreferrer" target="_blank">
                  Hydrui
                </a>
                , created by jchv and the Hydrui contributors.
              </p>
            </div>
          </div>
          <div className="flex gap-3 border-t-base-300 pt-4">
            <PushButton onClick={onClose}>Thanks, Shitman!</PushButton>
          </div>
        </div>
      </div>
    </FocusTrap>
  );
};

export default AboutModal;
