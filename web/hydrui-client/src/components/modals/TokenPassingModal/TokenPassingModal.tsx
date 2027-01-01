import ModalBackdrop from "@/components/widgets/ModalBackdrop/ModalBackdrop";
import { FocusTrap } from "focus-trap-react";
import React from "react";

import PushButton from "@/components/widgets/PushButton/PushButton";
import { useShortcut } from "@/hooks/useShortcut";
import { usePreferencesActions } from "@/store/preferencesStore";

interface TokenPassingModalProps {
  onClose: () => void;
}

const TokenPassingModal: React.FC<TokenPassingModalProps> = ({ onClose }) => {
  useShortcut({
    Escape: onClose,
  });

  const { setAllowTokenPassing } = usePreferencesActions();

  const handleAllow = () => {
    setAllowTokenPassing(true);
    onClose();
  };

  return (
    <FocusTrap focusTrapOptions={{ allowOutsideClick: true }}>
      <div className="modal-open modal z-55 overflow-y-auto">
        <ModalBackdrop onClick={onClose} />

        <div className="modal-box my-4 max-h-none w-[calc(100%-2rem)] max-w-md overflow-visible p-0">
          {/* Header */}
          <div className="border-b border-base-300 p-4">
            <h3 className="text-lg font-semibold">Token Passing Required</h3>
          </div>

          {/* Content */}
          <div className="p-4">
            <p className="my-2 text-content-soft">
              This action requires passing your hydrus network token to an
              external web application. While it is unlikely to be a problem,
              technically,{" "}
              <b>
                the external web application can use this token to access your
                hydrus network API if it is malicious
              </b>
              . If you want to mitigate this risk, when self-hosting Tucana,
              server mode provides a more secure way to proxy requests from
              external web applications to the hydrus network API.
            </p>
            <p className="my-2 text-content-soft">
              Most users can probably allow token passing without losing sleep.
              Just be aware that it is insecure.
            </p>
          </div>

          {/* Footer */}
          <div className="flex justify-end gap-2 border-t border-base-300 p-4">
            <PushButton onClick={onClose} variant="secondary">
              Cancel
            </PushButton>
            <PushButton onClick={handleAllow} variant="primary">
              Allow Token Passing
            </PushButton>
          </div>
        </div>
      </div>
    </FocusTrap>
  );
};

export default TokenPassingModal;
