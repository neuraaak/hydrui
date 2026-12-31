import ModalBackdrop from "@/components/widgets/ModalBackdrop/ModalBackdrop";
import { FocusTrap } from "focus-trap-react";
import React, { useCallback, useState } from "react";

import ColorEditor from "@/components/widgets/ColorEditor/ColorEditor";
import PushButton from "@/components/widgets/PushButton/PushButton";
import { useShortcut } from "@/hooks/useShortcut";
import {
  DEFAULT_NAMESPACED_COLOR,
  usePreferencesStore,
} from "@/store/preferencesStore";

interface EditColorProps {
  namespace: string | boolean;
  onClose: () => void;
}

const EditColorModal: React.FC<EditColorProps> = ({ namespace, onClose }) => {
  const {
    tagColors: {
      defaultNamespacedColor,
      defaultUnnamespacedColor,
      namespaceColors,
    },
    actions: {
      setDefaultNamespacedColor,
      setDefaultUnnamespacedColor,
      setNamespaceColor,
    },
  } = usePreferencesStore();
  const colorName =
    namespace === true
      ? "default with namespace"
      : namespace === false
        ? "default without namespace"
        : namespace;
  const [color, setColor] = useState(
    namespace === true
      ? defaultNamespacedColor
      : namespace === false
        ? defaultUnnamespacedColor
        : (namespaceColors[namespace] ?? DEFAULT_NAMESPACED_COLOR),
  );
  const saveColor = useCallback(() => {
    if (namespace === true) {
      setDefaultNamespacedColor(color);
    } else if (namespace === false) {
      setDefaultUnnamespacedColor(color);
    } else {
      setNamespaceColor(namespace, color);
    }
    onClose();
  }, [
    namespace,
    onClose,
    setDefaultNamespacedColor,
    color,
    setDefaultUnnamespacedColor,
    setNamespaceColor,
  ]);
  useShortcut({
    Escape: onClose,
  });
  return (
    <FocusTrap focusTrapOptions={{ allowOutsideClick: true }}>
      <div className="modal-open modal z-60 overflow-y-auto">
        <ModalBackdrop onClick={onClose} />
        <div className="modal-box my-4 max-h-none w-[calc(100%-2rem)] max-w-md overflow-visible p-0">
          {/* Header */}
          <div className="border-b border-base-300 p-4">
            <h3 className="text-lg font-semibold">Edit Color ({colorName})</h3>
          </div>
          {/* Content */}
          <div className="p-4">
            <ColorEditor color={color} setColor={setColor}></ColorEditor>
          </div>
          {/* Footer */}
          <div className="flex justify-end gap-2 border-t border-base-300 p-4">
            <PushButton onClick={onClose} variant="secondary">
              Cancel
            </PushButton>
            <PushButton onClick={saveColor} variant="primary">
              Save
            </PushButton>
          </div>
        </div>
      </div>
    </FocusTrap>
  );
};

export default EditColorModal;
