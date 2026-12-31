import { BookmarkIcon, ClockIcon, Trash2Icon } from "lucide-react";
import React, { useCallback, useRef, useState } from "react";

import { Suggestions, getSuggestions } from "@/utils/script/infer";
import { Parser } from "@/utils/script/parse";
import { Resolver } from "@/utils/script/resolver";
import { Span } from "@/utils/script/span";

import PushButton from "../PushButton/PushButton";

interface ExprInputProps {
  onEnter: () => void;
  getPlaceholders: () => Resolver;
  expressionHistory: string[];
  savedExpressions: Record<string, string>;
  clearExpressionHistory: () => void;
  saveExpression: (name: string, expression: string) => void;
  deleteExpression: (name: string) => void;
  disabled?: boolean;
  ref?: React.RefObject<HTMLInputElement | null>;
}

function spliceString(str: string, span: Span, add: string) {
  return str.slice(0, span.start) + add + str.slice(span.end);
}

const ExprInput: React.FC<ExprInputProps> = ({
  onEnter,
  getPlaceholders,
  expressionHistory,
  savedExpressions,
  clearExpressionHistory,
  saveExpression,
  deleteExpression,
  disabled,
  ref,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const measureRef = useRef<HTMLSpanElement | null>(null);
  const [suggestions, setSuggestions] = useState<Suggestions>();
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(0);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [popupView, setPopupView] = useState<"history" | "bookmarks" | null>(
    null,
  );
  const [cursorXPosition, setCursorXPosition] = useState(0);
  const suggestionsRef = useRef<HTMLDivElement>(null);
  const bookmarkNameRef = useRef<HTMLInputElement>(null);
  const [currentBookmarkName, setCurrentBookmarkName] = useState("");

  const refreshSuggestions = useCallback(() => {
    if (!inputRef.current || !inputRef.current.selectionStart) {
      return;
    }
    try {
      const parsed = new Parser(inputRef.current.value, true).parseExpression();
      const suggestions = getSuggestions(
        getPlaceholders(),
        parsed,
        inputRef.current.selectionStart,
      );

      if (
        suggestions instanceof Suggestions &&
        suggestions.identifiers.length > 0
      ) {
        if (measureRef.current && inputRef.current) {
          const textBeforeCursor = inputRef.current.value.substring(
            0,
            suggestions.replaceSpan.start,
          );
          measureRef.current.textContent = textBeforeCursor;
          const textWidth = measureRef.current.offsetWidth;
          const scrollLeft = inputRef.current.scrollLeft;
          setCursorXPosition(textWidth - scrollLeft);
        }
        setSuggestions(suggestions);
        setShowSuggestions(true);
      } else {
        setSuggestions(undefined);
        setShowSuggestions(false);
      }
    } catch (e) {
      console.error(`Unexpected crash during speculative execution: ${e}`);
      throw e;
    }
  }, [getPlaceholders]);
  const acceptSuggestion = useCallback(
    (replaceSpan: Span, suggestion: string) => {
      if (!inputRef.current) {
        return;
      }
      inputRef.current.value = spliceString(
        inputRef.current.value,
        replaceSpan,
        suggestion,
      );
      const newPos = replaceSpan.start + suggestion.length;
      inputRef.current.setSelectionRange(newPos, newPos);
      setSuggestions(undefined);
      setShowSuggestions(false);
    },
    [],
  );
  const handleInputKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (!inputRef.current) return;
      if (showSuggestions && suggestions) {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          setSelectedSuggestionIndex((prev) =>
            prev < suggestions.identifiers.length - 1
              ? prev + 1
              : suggestions.identifiers.length - 1,
          );
          return;
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          setSelectedSuggestionIndex((prev) => (prev > -1 ? prev - 1 : -1));
          return;
        } else if (e.key === "Tab" && suggestions.identifiers.length > 0) {
          if (
            selectedSuggestionIndex >= 0 &&
            suggestions.identifiers[selectedSuggestionIndex]
          ) {
            e.preventDefault();
            const selectedSuggestion =
              suggestions.identifiers[selectedSuggestionIndex];
            acceptSuggestion(suggestions.replaceSpan, selectedSuggestion);
            return;
          }
        } else if (e.key === "Enter") {
          e.preventDefault();
          if (
            selectedSuggestionIndex >= 0 &&
            suggestions.identifiers[selectedSuggestionIndex]
          ) {
            const selectedSuggestion =
              suggestions.identifiers[selectedSuggestionIndex];
            acceptSuggestion(suggestions.replaceSpan, selectedSuggestion);
            return;
          }
        } else if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          setShowSuggestions(false);
          return;
        }
      }
      if (e.key === "Enter") {
        e.preventDefault();
        onEnter();
      }
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        requestAnimationFrame(refreshSuggestions);
      }
    },
    [
      acceptSuggestion,
      refreshSuggestions,
      selectedSuggestionIndex,
      showSuggestions,
      suggestions,
      onEnter,
    ],
  );
  const saveBookmark = useCallback(() => {
    if (!inputRef.current || !bookmarkNameRef.current) {
      return;
    }
    const name = bookmarkNameRef.current.value;
    const expression = inputRef.current.value;
    saveExpression(name, expression);
    setCurrentBookmarkName(name);
    setPopupView(null);
  }, [saveExpression]);
  const removeBookmark = useCallback(
    (name: string) => {
      deleteExpression(name);
    },
    [deleteExpression],
  );
  const loadBookmark = useCallback((name: string, expression: string) => {
    if (!inputRef.current) {
      return;
    }
    setCurrentBookmarkName(name);
    inputRef.current.value = expression;
    setPopupView(null);
  }, []);
  const setRefs = useCallback(
    (element: HTMLInputElement | null) => {
      inputRef.current = element;
      if (ref) {
        ref.current = element;
      }
    },
    [ref],
  );
  return (
    <>
      <div className="relative flex gap-2 rounded-field border border-edge bg-base-200 p-2 has-[input:focus]:outline-2 has-[input:focus]:outline-offset-2 has-[input:focus]:outline-primary-text">
        <input
          ref={setRefs}
          type="text"
          placeholder="Enter an expression..."
          className="flex-1 font-mono text-sm text-base-content focus:outline-hidden"
          disabled={disabled}
          autoFocus={true}
          defaultValue={expressionHistory[0] ?? ""}
          onKeyDown={handleInputKeyDown}
          onChange={refreshSuggestions}
        />
        <button
          className={
            popupView === "history"
              ? "text-primary-text"
              : "text-content-soft hover:text-base-content"
          }
          title="History"
          onClick={() =>
            setPopupView(popupView === "history" ? null : "history")
          }
        >
          <ClockIcon className="size-5" />
        </button>
        <button
          className={
            popupView === "bookmarks"
              ? "text-primary-text"
              : "text-content-soft hover:text-base-content"
          }
          title="Bookmarks"
          onClick={() =>
            setPopupView(popupView === "bookmarks" ? null : "bookmarks")
          }
        >
          <BookmarkIcon fill="currentColor" className="size-5" />
        </button>
        <span
          ref={measureRef}
          style={{
            position: "absolute",
            visibility: "hidden",
            whiteSpace: "pre",
            fontFamily: '"JetBrains Mono Variable", monospace',
            fontSize: "0.875rem",
            padding: "0.5rem",
          }}
        />
        {popupView && (
          <div className="absolute right-0 z-10 mt-8 max-h-60 w-75 cursor-default overflow-y-auto rounded-field border border-edge bg-base-100 p-2">
            {popupView === "history" && (
              <div className="expr-history">
                <div className="mb-2 h-25 overflow-y-auto rounded-field bg-base-200 p-2">
                  {expressionHistory.length > 0 ? (
                    expressionHistory.map((expression, index) => (
                      <button
                        className="block w-full overflow-x-hidden rounded-field p-1 text-left font-mono text-sm break-keep text-ellipsis hover:bg-base-100"
                        key={index}
                        title={expression}
                      >
                        {expression}
                      </button>
                    ))
                  ) : (
                    <>History is empty.</>
                  )}
                </div>
                <PushButton
                  variant="danger"
                  className="px-2 py-1"
                  onClick={clearExpressionHistory}
                >
                  Clear
                </PushButton>
              </div>
            )}
            {popupView === "bookmarks" && (
              <div className="expr-bookmarks">
                <div className="mb-2 h-25 overflow-y-auto rounded-field bg-base-200 p-2">
                  {Object.entries(savedExpressions).length > 0 ? (
                    Object.entries(savedExpressions).map(
                      ([name, expression], index) => (
                        <div
                          className="flex w-full overflow-x-hidden rounded-field p-1 text-left text-sm break-keep text-ellipsis hover:bg-base-100"
                          key={index}
                        >
                          <button
                            className="grow text-left"
                            title={expression}
                            onClick={() => loadBookmark(name, expression)}
                          >
                            {name}
                          </button>
                          <button
                            className="text-content-soft hover:text-base-content"
                            title="Remove bookmark"
                            onClick={() => removeBookmark(name)}
                          >
                            <Trash2Icon className="size-4" />
                          </button>
                        </div>
                      ),
                    )
                  ) : (
                    <>No bookmarks.</>
                  )}
                </div>
                <div className="flex">
                  <input
                    className="input mr-2 grow"
                    type="text"
                    defaultValue={currentBookmarkName}
                    ref={bookmarkNameRef}
                  ></input>
                  <PushButton
                    variant="primary"
                    className="px-2 py-1"
                    onClick={saveBookmark}
                  >
                    Save
                  </PushButton>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      {showSuggestions && suggestions && (
        <div
          ref={suggestionsRef}
          className="absolute z-10 mt-1 max-h-60 w-50 overflow-y-auto rounded-field bg-base-300 font-mono text-sm"
          style={{ left: `${cursorXPosition}px` }}
        >
          {suggestions.identifiers.map((suggestion, index) => (
            <div
              key={suggestion}
              className={`flex cursor-pointer items-center justify-between p-1 ${index === selectedSuggestionIndex ? "bg-primary text-primary-content" : "hover:bg-edge"}`}
              onClick={() =>
                acceptSuggestion(suggestions.replaceSpan, suggestion)
              }
              onMouseEnter={() => setSelectedSuggestionIndex(index)}
              tabIndex={0}
            >
              {suggestion}
            </div>
          ))}
        </div>
      )}
    </>
  );
};

export default ExprInput;
