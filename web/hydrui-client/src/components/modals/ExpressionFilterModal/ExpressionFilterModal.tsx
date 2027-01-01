import ModalBackdrop from "@/components/widgets/ModalBackdrop/ModalBackdrop";
import { InfoIcon } from "lucide-react";
import { FocusTrap } from "focus-trap-react";
import React, { useCallback, useRef, useState } from "react";

import { FileMetadata } from "@/api/types";
import ExprInput from "@/components/widgets/ExprInput/ExprInput";
import PushButton from "@/components/widgets/PushButton/PushButton";
import { EXPRESSIONS_URL } from "@/constants/links";
import { useShortcut } from "@/hooks/useShortcut";
import { usePageActions } from "@/store/pageStore";
import { useToastActions } from "@/store/toastStore";
import { useUIStateStore } from "@/store/uiStateStore";
import { evaluate } from "@/utils/script/eval";
import { FileValue } from "@/utils/script/file";
import { Parser } from "@/utils/script/parse";
import { StandardResolver } from "@/utils/script/resolver";
import { BooleanValue } from "@/utils/script/value";

interface ExpressionFilterModalProps {
  onClose: () => void;
}

const ExpressionFilterModal: React.FC<ExpressionFilterModalProps> = ({
  onClose,
}) => {
  useShortcut({
    Escape: onClose,
  });
  const inputRef = useRef<HTMLInputElement | null>(null);
  const { addToast, removeToast } = useToastActions();
  const { filterFilesFromView } = usePageActions();
  const {
    filterExpressionHistory,
    savedFilterExpressions,
    actions: {
      recordFilterExpression,
      clearFilterExpressionHistory,
      saveFilterExpression,
      deleteFilterExpression,
    },
  } = useUIStateStore();
  const [isLoading, setIsLoading] = useState(false);
  const getPlaceholders = useCallback(() => {
    return new StandardResolver(new Map([["file", FileValue.placeholder()]]));
  }, []);
  const execute = useCallback(async () => {
    if (!inputRef.current) {
      return;
    }
    const expr = inputRef.current.value;
    const toast = addToast("Executing filter script...", "info", {
      duration: false,
    });
    setIsLoading(true);
    try {
      const parsed = new Parser(expr).parseExpression();
      await filterFilesFromView(async (file: FileMetadata) => {
        return BooleanValue.from(
          await evaluate(
            new StandardResolver(new Map([["file", new FileValue(file)]])),
            parsed,
          ),
        ).value;
      });
      addToast("Filter operation complete.", "success");
    } catch (e) {
      addToast(`Error running filter: ${e}`, "error");
    } finally {
      setIsLoading(false);
      removeToast(toast);
    }
    recordFilterExpression(expr);
    onClose();
  }, [
    addToast,
    recordFilterExpression,
    onClose,
    filterFilesFromView,
    removeToast,
  ]);
  return (
    <FocusTrap focusTrapOptions={{ allowOutsideClick: true }}>
      <div className="modal-open modal z-55 overflow-y-auto">
        <ModalBackdrop onClick={onClose} />

        <div className="modal-box my-4 max-h-none w-[calc(100%-2rem)] max-w-md overflow-visible p-0">
          {/* Header */}
          <div className="border-b border-base-300 p-4">
            <h3 className="text-lg font-semibold">Expression Filter</h3>
          </div>

          {/* Content */}
          <div className="p-4">
            <ExprInput
              onEnter={execute}
              getPlaceholders={getPlaceholders}
              expressionHistory={filterExpressionHistory}
              savedExpressions={savedFilterExpressions}
              clearExpressionHistory={clearFilterExpressionHistory}
              saveExpression={saveFilterExpression}
              deleteExpression={deleteFilterExpression}
              disabled={isLoading}
              ref={inputRef}
            />
            <div className="mt-2 text-[0.85rem] [&_code]:rounded-field [&_code]:bg-base-200 [&_code]:p-1 [&_code]:text-xs [&_ul]:ml-4 [&_ul]:list-[square]">
              <h3>Hint</h3>
              <p>
                Enter an expression that evaluates to <code>true</code> for
                files to keep.
              </p>
              <ul>
                <li>
                  Match files with less than 5 tags:{" "}
                  <code>file.tags.length &lt; 5</code>
                </li>
                <li>
                  Match files with suspiciously short URLs:{" "}
                  <code>file.urls.some(lambda url: url.length &lt; 15)</code>
                </li>
              </ul>
            </div>
          </div>

          {/* Footer */}
          <div className="flex justify-end gap-2 border-t border-base-300 p-4">
            <a
              className="btn btn-primary"
              style={{
                marginRight: "auto",
              }}
              href={EXPRESSIONS_URL}
              target="_blank"
              rel="noreferrer"
            >
              <div
                style={{
                  display: "flex",
                  gap: "8px",
                }}
              >
                <InfoIcon width="20" height="20"></InfoIcon>
                Help
              </div>
            </a>
            <PushButton
              onClick={onClose}
              variant="secondary"
              disabled={isLoading}
            >
              Cancel
            </PushButton>
            <PushButton
              onClick={execute}
              variant="primary"
              disabled={isLoading}
            >
              Filter
            </PushButton>
          </div>
        </div>
      </div>
    </FocusTrap>
  );
};

export default ExpressionFilterModal;
