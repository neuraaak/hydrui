import ModalBackdrop from "@/components/widgets/ModalBackdrop/ModalBackdrop";
import { InfoIcon } from "lucide-react";
import { FocusTrap } from "focus-trap-react";
import React, { useCallback, useRef, useState } from "react";

import ExprInput from "@/components/widgets/ExprInput/ExprInput";
import PushButton from "@/components/widgets/PushButton/PushButton";
import { EXPRESSIONS_URL } from "@/constants/links";
import { useShortcut } from "@/hooks/useShortcut";
import { usePageActions, usePageStore } from "@/store/pageStore";
import { useToastActions } from "@/store/toastStore";
import { useUIStateStore } from "@/store/uiStateStore";
import { evaluate } from "@/utils/script/eval";
import { FileValue } from "@/utils/script/file";
import { Parser } from "@/utils/script/parse";
import { StandardResolver } from "@/utils/script/resolver";
import { NumberValue, StringValue } from "@/utils/script/value";

interface ExpressionSortModalProps {
  onClose: () => void;
}

const ExpressionSortModal: React.FC<ExpressionSortModalProps> = ({
  onClose,
}) => {
  useShortcut({
    Escape: onClose,
  });
  const inputRef = useRef<HTMLInputElement | null>(null);
  const { addToast, removeToast } = useToastActions();
  const { loadedFiles } = usePageStore();
  const { sortFilesFromView } = usePageActions();
  const {
    sortExpressionHistory,
    savedSortExpressions,
    actions: {
      recordSortExpression,
      clearSortExpressionHistory,
      saveSortExpression,
      deleteSortExpression,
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
    const toast = addToast("Executing sort script...", "info", {
      duration: false,
    });
    setIsLoading(true);
    try {
      const parsed = new Parser(expr).parseExpression();
      const scores = (
        await Promise.all(
          loadedFiles.map((file) =>
            evaluate(
              new StandardResolver(new Map([["file", new FileValue(file)]])),
              parsed,
            ),
          ),
        )
      ).map((value) => {
        if (value instanceof NumberValue) {
          return value.value;
        }
        if (value instanceof StringValue) {
          return value.value;
        }
        throw new Error(
          `Expected comparator to return number or string (got ${value.name})`,
        );
      });
      await sortFilesFromView((a: number, b: number) => {
        if (scores[a]! > scores[b]!) {
          return 1;
        } else if (scores[a]! < scores[b]!) {
          return -1;
        } else {
          return 0;
        }
      });
      addToast("Sort operation complete.", "success");
    } catch (e) {
      addToast(`Error running sort: ${e}`, "error");
    } finally {
      setIsLoading(false);
      removeToast(toast);
    }
    recordSortExpression(expr);
    onClose();
  }, [
    addToast,
    recordSortExpression,
    onClose,
    loadedFiles,
    sortFilesFromView,
    removeToast,
  ]);
  return (
    <FocusTrap focusTrapOptions={{ allowOutsideClick: true }}>
      <div className="modal-open modal z-55 overflow-y-auto">
        <ModalBackdrop onClick={onClose} />

        <div className="modal-box my-4 max-h-none w-[calc(100%-2rem)] max-w-md overflow-visible p-0">
          {/* Header */}
          <div className="border-b border-base-300 p-4">
            <h3 className="text-lg font-semibold">Expression Sort</h3>
          </div>

          {/* Content */}
          <div className="p-4">
            <ExprInput
              onEnter={execute}
              getPlaceholders={getPlaceholders}
              expressionHistory={sortExpressionHistory}
              savedExpressions={savedSortExpressions}
              clearExpressionHistory={clearSortExpressionHistory}
              saveExpression={saveSortExpression}
              deleteExpression={deleteSortExpression}
              disabled={isLoading}
              ref={inputRef}
            />
            <div className="mt-2 text-[0.85rem] [&_code]:rounded-field [&_code]:bg-base-200 [&_code]:p-1 [&_code]:text-xs [&_h3]:text-base [&_ul]:ml-4 [&_ul]:list-[square]">
              <h3>Hint</h3>
              <p>
                Enter an expression that evaluates to a string or number to sort
                by for each file.
              </p>
              <ul>
                <li>
                  Sort by numeric range descending:{" "}
                  <code>-file.numericRating</code>
                </li>
                <li>
                  Sort files with a <code>tagme</code> tag first:{" "}
                  <code>file.tags.contains(&quot;tagme&quot;) ? 0 : 1</code>
                </li>
                <li>
                  Sort by SHA-256 hash: <code>file.hash</code>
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
              Sort
            </PushButton>
          </div>
        </div>
      </div>
    </FocusTrap>
  );
};

export default ExpressionSortModal;
