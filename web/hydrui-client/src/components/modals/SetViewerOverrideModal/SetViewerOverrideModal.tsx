import ModalBackdrop from "@/components/widgets/ModalBackdrop/ModalBackdrop";
import { FocusTrap } from "focus-trap-react";
import React, { useCallback, useMemo, useRef, useState } from "react";

import PushButton from "@/components/widgets/PushButton/PushButton";
import { HydrusFileType, filetypeEnumToString } from "@/constants/filetypes";
import { viewers } from "@/file/viewers";
import { useShortcut } from "@/hooks/useShortcut";
import { usePreferencesStore } from "@/store/preferencesStore";

interface SetViewerOverrideModalModalProps {
  fileType: HydrusFileType;
  isPreview: boolean;
  onClose: () => void;
}

const SetViewerOverrideModalModal: React.FC<
  SetViewerOverrideModalModalProps
> = ({ fileType, isPreview, onClose }) => {
  useShortcut({
    Escape: onClose,
  });
  const {
    actions: { setFileTypeViewerOverride, setFileTypePreviewerOverride },
  } = usePreferencesStore();
  const inputRef = useRef<HTMLSelectElement | null>(null);
  const [showIncompatible, setShowIncompatible] = useState(false);
  const visibleViewers = useMemo(() => {
    return [...viewers.entries()]
      .filter((entry) => showIncompatible || entry[1].canHandle(fileType))
      .map((entry) => entry[0])
      .sort();
  }, [showIncompatible, fileType]);
  const save = useCallback(() => {
    if (!inputRef.current) {
      return;
    }
    const value = inputRef.current.value;
    if (isPreview) {
      setFileTypePreviewerOverride(fileType, value);
    } else {
      setFileTypeViewerOverride(fileType, value);
    }
    onClose();
  }, [
    isPreview,
    fileType,
    setFileTypePreviewerOverride,
    setFileTypeViewerOverride,
    onClose,
  ]);
  return (
    <FocusTrap focusTrapOptions={{ allowOutsideClick: true }}>
      <div className="modal-open modal z-55 overflow-y-auto">
        <ModalBackdrop onClick={onClose} />

        <div className="modal-box my-4 max-h-none w-[calc(100%-2rem)] max-w-md overflow-visible p-0">
          {/* Header */}
          <div className="border-b border-base-300 p-4">
            <h3 className="text-lg font-semibold">
              Viewer Override For {filetypeEnumToString.get(fileType)}
            </h3>
          </div>

          {/* Content */}
          <div className="p-4">
            <div className="mt-2 flex gap-2">
              <select className="select flex-1" name="select" ref={inputRef}>
                {visibleViewers.map((n) => (
                  <option value={n} key={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
            <div className="mt-2 flex gap-2">
              <label>
                <input
                  type="checkbox"
                  checked={showIncompatible}
                  className="select flex-1"
                  onChange={() => setShowIncompatible(!showIncompatible)}
                />{" "}
                Show Incompatible Viewers
              </label>
            </div>
          </div>

          {/* Footer */}
          <div className="flex justify-end gap-2 border-t border-base-300 p-4">
            <PushButton onClick={onClose} variant="secondary">
              Cancel
            </PushButton>
            <PushButton onClick={save} variant="primary">
              Save
            </PushButton>
          </div>
        </div>
      </div>
    </FocusTrap>
  );
};

export default SetViewerOverrideModalModal;
