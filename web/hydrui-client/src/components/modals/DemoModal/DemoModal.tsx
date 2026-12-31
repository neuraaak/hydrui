import ModalBackdrop from "@/components/widgets/ModalBackdrop/ModalBackdrop";
import { XIcon } from "lucide-react";
import { FocusTrap } from "focus-trap-react";
import React from "react";

import PushButton from "@/components/widgets/PushButton/PushButton";
import { GETTING_STARTED_URL } from "@/constants/links";
import { useShortcut } from "@/hooks/useShortcut";

interface DemoModalProps {
  onClose: () => void;
}

const DemoModal: React.FC<DemoModalProps> = ({ onClose }) => {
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
          <div className="relative">
            <div className="flex items-start justify-between">
              <h2 className="text-xl font-semibold text-base-content">
                About This Demo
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
              <p>This is a local-only demo of Tucana.</p>
              <p>
                <b>
                  This demo runs entirely in your browser. No data is ever sent
                  anywhere, and all data will be lost upon reloading the page.
                </b>
              </p>
              <p>
                You can upload files, edit tags, URLs, notes, and play with
                search queries here. Not all functionality is 100% identical to
                using Tucana with a real hydrus network instance, but it is
                fairly similar. You can get an idea of what Tucana feels like
                and is capable of.
              </p>
              <p>
                For example, you can drag in a Photoshop .psd file to test
                Tucana&rsquo;s PSD viewer.
              </p>
              <p>
                If you like this demo, be sure to check out the{" "}
                <a href={GETTING_STARTED_URL}>documentation</a> and try setting
                up Tucana with your own hydrus network instance.
              </p>
            </div>
          </div>
          <div className="flex gap-3 border-t-base-300 pt-4">
            <PushButton onClick={onClose}>Dismiss</PushButton>
          </div>
        </div>
      </div>
    </FocusTrap>
  );
};

export default DemoModal;
