import {
  ArrowDownWideNarrowIcon,
  ArrowUpNarrowWideIcon,
  CircleAlertIcon,
  SearchIcon,
  XIcon,
  ZapIcon,
} from "lucide-react";
import React, {
  KeyboardEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import TagLabel from "@/components/widgets/TagLabel/TagLabel";
import { SortFilesBy, sortFilesByEnumToString } from "@/constants/sort";
import { client } from "@/store/apiStore";

import {
  FileTypeSystemTag,
  RatingServiceSystemTag,
  RatingSystemTag,
  SimpleSystemTag,
  TagAsNumberTag,
  TagSuggestionUIProps,
} from "./SystemTagUI";

type TagSuggestionUIRenderer = (props: TagSuggestionUIProps) => React.ReactNode;

interface TagSuggestion {
  value: string;
  count?: number;
  ui?: TagSuggestionUIRenderer;
}

function SimpleNumericTag(tag: string): TagSuggestion {
  return {
    value: `system:${tag}`,
    ui: (props) => <SimpleSystemTag tag={tag} type="numeric" {...props} />,
  };
}

function SimpleTextTag(tag: string): TagSuggestion {
  return {
    value: `system:${tag}`,
    ui: (props) => <SimpleSystemTag tag={tag} type="text" {...props} />,
  };
}

function RatingServiceTag(tag: string): TagSuggestion {
  return {
    value: `system:${tag}`,
    ui: (props) => <RatingServiceSystemTag tag={tag} {...props} />,
  };
}

function FileTypeTag(tag: string): TagSuggestion {
  return {
    value: `system:${tag}`,
    ui: (props) => <FileTypeSystemTag tag={tag} {...props} />,
  };
}

const SYSTEM_SUGGESTIONS: TagSuggestion[] = [
  { value: "system:everything" },
  { value: "system:inbox" },
  { value: "system:archive" },
  { value: "system:has duration" },
  { value: "system:no duration" },
  { value: "system:is the best quality file of its duplicate group" },
  { value: "system:is not the best quality file of its duplicate group" },
  { value: "system:has audio" },
  { value: "system:no audio" },
  { value: "system:has exif" },
  { value: "system:no exif" },
  { value: "system:has embedded metadata" },
  { value: "system:no embedded metadata" },
  { value: "system:has icc profile" },
  { value: "system:no icc profile" },
  { value: "system:has tags" },
  { value: "system:no tags" },
  { value: "system:untagged" },
  { value: "system:has notes" },
  { value: "system:no notes" },
  { value: "system:does not have notes" },
  SimpleNumericTag("number of tags"),
  SimpleNumericTag("height"),
  SimpleNumericTag("width"),
  SimpleNumericTag("limit"),
  SimpleNumericTag("views"),
  SimpleNumericTag("views in media"),
  SimpleNumericTag("views in preview"),
  SimpleNumericTag("num notes"),
  SimpleTextTag("has note with name"),
  SimpleTextTag("no note with name"),
  SimpleTextTag("has domain"),
  SimpleTextTag("does not have domain"),
  SimpleTextTag("has a url with class"),
  SimpleTextTag("does not have a url with url class"),
  { value: "system:rating", ui: (props) => <RatingSystemTag {...props} /> },
  RatingServiceTag("has a rating for"),
  RatingServiceTag("does not have a rating for"),
  {
    value: "system:tag as number",
    ui: (props) => <TagAsNumberTag {...props} />,
  },
  FileTypeTag("filetype"),
];

enum Prefix {
  Empty = "",
  Negate = "-",
}

export interface SearchBarControls {
  searchSort: SortFilesBy;
  searchAscending: boolean;
  searchStatus: "initial" | "loading" | "loaded";
  searchError: string | null;
  autoSearch: boolean;
  setSearchSort: (sort: SortFilesBy) => void;
  setSearchAscending: (ascending: boolean) => void;
  performSearch: () => void;
  setAutoSearch: (autoSearch: boolean) => void;
}

export interface SearchBarProps {
  searchTags: string[];
  addSearchTag: (tag: string) => void;
  removeSearchTag: (tag: string) => void;
  controls?: SearchBarControls;
}

const QUERY_EDITOR_CONTROLS: SearchBarControls = {
  searchSort: SortFilesBy.IMPORT_TIME,
  searchAscending: false,
  searchStatus: "initial",
  searchError: null,
  autoSearch: false,
  setSearchSort: () => {},
  setSearchAscending: () => {},
  performSearch: () => {},
  setAutoSearch: () => {},
};

export const SearchBar: React.FC<SearchBarProps> = ({
  searchTags,
  addSearchTag,
  removeSearchTag,
  controls,
}) => {
  const {
    searchSort,
    searchAscending,
    searchStatus,
    searchError,
    autoSearch,
    setSearchSort,
    setSearchAscending,
    performSearch,
    setAutoSearch,
  } = controls ?? QUERY_EDITOR_CONTROLS;
  const [input, setInput] = useState("");
  const [suggestions, setSuggestions] = useState<TagSuggestion[]>([]);
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(-1);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [editingTagIndex, setEditingTagIndex] = useState<number | null>(null);
  const [currentTagUI, setCurrentTagUI] = useState<{
    ui: TagSuggestionUIRenderer;
  } | null>(null);
  const abortController = useRef<AbortController | null>(null);

  const [hasFocus, setHasFocus] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  let trimmedInput = input.trim();
  const isNegated = trimmedInput.startsWith(Prefix.Negate);
  if (isNegated) {
    trimmedInput = trimmedInput.slice(1);
  }
  const prefix = isNegated ? Prefix.Negate : Prefix.Empty;

  // Fetch tag suggestions when input changes
  useEffect(() => {
    const fetchSuggestions = async () => {
      if (currentTagUI !== null) {
        return;
      }
      if (!hasFocus) {
        setSuggestions([]);
        setShowSuggestions(false);
        return;
      }
      if (trimmedInput === "" || trimmedInput.startsWith("system:")) {
        setSuggestions([
          ...SYSTEM_SUGGESTIONS.filter(({ value }) =>
            value.startsWith(trimmedInput),
          ),
          ...SYSTEM_SUGGESTIONS.filter(
            ({ value }) => value.indexOf(trimmedInput.slice(7)) > 7,
          ),
        ]);
        setSelectedSuggestionIndex(-1);
        setShowSuggestions(true);
        return;
      }

      try {
        abortController.current?.abort();
        abortController.current = new AbortController();
        const response = await client.searchTags(
          trimmedInput,
          undefined,
          abortController.current.signal,
        );
        setCurrentTagUI(null);
        setSuggestions(response.tags.slice(0, 100));
        setSelectedSuggestionIndex(-1);
        setShowSuggestions(response.tags.length > 0);
      } catch (error) {
        if (!(error instanceof Error) || error.name !== "AbortError") {
          console.error("Failed to fetch tag suggestions:", error);
          setSuggestions([]);
        }
      }
    };

    const timeoutId = setTimeout(fetchSuggestions, 300);

    return () => {
      abortController.current?.abort();
      clearTimeout(timeoutId);
    };
  }, [hasFocus, trimmedInput, currentTagUI]);

  // Add a tag and reset input
  const addTag = useCallback(
    (tag: string | TagSuggestion) => {
      if (typeof tag !== "string") {
        if (tag.ui) {
          setCurrentTagUI({ ui: tag.ui });
          return;
        } else {
          tag = tag.value;
        }
      }
      if (prefix) {
        tag = prefix + tag;
      }
      if (editingTagIndex !== null) {
        // Replace the tag at editingTagIndex
        const newTags = [...searchTags];
        newTags[editingTagIndex] = tag;
        if (searchTags[editingTagIndex]) {
          removeSearchTag(searchTags[editingTagIndex]);
          addSearchTag(tag);
        }
        setEditingTagIndex(null);
      } else {
        addSearchTag(tag);
      }

      setInput("");
      setShowSuggestions(false);
    },
    [addSearchTag, editingTagIndex, removeSearchTag, searchTags, prefix],
  );

  // Handle keyboard navigation
  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
      const selectedOrFirstSuggestionIndex = Math.max(
        0,
        selectedSuggestionIndex,
      );
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedSuggestionIndex((prev) =>
          prev < suggestions.length - 1 ? prev + 1 : prev,
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        // This tricky behavior is working as intended:
        // - When prev == 0, up arrow pushes to -1.
        // - When prev == -1, up arrow pushes to 0.
        // This makes it so that pressing up with nothing selected selects the top
        // suggestion, but pressing up again deselects it. A little tricky, but it
        // feels more ergonomic than having up do nothing at -1.
        setSelectedSuggestionIndex((prev) => (prev > -1 ? prev - 1 : 0));
      } else if (
        e.key === "Tab" &&
        suggestions.length > 0 &&
        suggestions[selectedOrFirstSuggestionIndex] &&
        // Do not override tab if there is no input, otherwise tabbing the Tucana
        // UI becomes very annoying.
        trimmedInput !== ""
      ) {
        e.preventDefault();
        addTag(suggestions[selectedOrFirstSuggestionIndex]);
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (
          suggestions.length > 0 &&
          showSuggestions &&
          selectedSuggestionIndex > -1 &&
          suggestions[selectedSuggestionIndex]
        ) {
          addTag(suggestions[selectedSuggestionIndex]);
        } else if (trimmedInput !== "") {
          addTag(trimmedInput);
        } else {
          // If input is empty, just perform the search
          performSearch();
        }
      } else if (e.key === "Escape" && showSuggestions) {
        e.preventDefault();
        e.stopPropagation();
        if (currentTagUI) {
          setCurrentTagUI(null);
        } else {
          setShowSuggestions(false);
        }
      } else if (
        e.key === "Escape" &&
        editingTagIndex !== null &&
        searchTags[editingTagIndex]
      ) {
        e.preventDefault();
        e.stopPropagation();
        setEditingTagIndex(null);
        setInput("");
      } else if (e.key === "Backspace") {
        if (trimmedInput.length === 0 && searchTags.length > 0) {
          e.preventDefault();
          if (editingTagIndex !== null && searchTags[editingTagIndex]) {
            removeSearchTag(searchTags[editingTagIndex]);
            setEditingTagIndex(null);
          } else {
            const index = searchTags.length - 1;
            if (searchTags[index]) {
              setEditingTagIndex(index);
              setInput(searchTags[index]);
            }
            if (inputRef.current) {
              inputRef.current.focus();
            }
          }
        }
      }
    },
    [
      addTag,
      currentTagUI,
      editingTagIndex,
      trimmedInput,
      performSearch,
      removeSearchTag,
      searchTags,
      selectedSuggestionIndex,
      showSuggestions,
      suggestions,
    ],
  );

  // Remove a tag
  const handleRemoveTag = useCallback(
    (tag: string) => {
      removeSearchTag(tag);
    },
    [removeSearchTag],
  );

  // Edit a tag
  const handleEditTag = useCallback(
    (index: number) => {
      if (searchTags[index]) {
        setEditingTagIndex(index);
        setInput(searchTags[index]);
        if (inputRef.current) {
          inputRef.current.focus();
        }
      }
    },
    [searchTags],
  );

  // Execute the search
  const handleSearch = useCallback(() => {
    if (input.trim() !== "") {
      addTag(input.trim());
    } else {
      performSearch();
    }
  }, [addTag, input, performSearch]);

  // Toggle auto-search
  const toggleAutoSearch = useCallback(() => {
    setAutoSearch(!autoSearch);
  }, [autoSearch, setAutoSearch]);

  const toggleSearchDirection = useCallback(() => {
    setSearchAscending(!searchAscending);
  }, [searchAscending, setSearchAscending]);

  // Handle clicks outside the suggestions
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        !suggestionsRef.current?.contains(event.target as Node) &&
        !inputRef.current?.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
        setCurrentTagUI(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <div className="w-full max-sm:contents">
      <div className="flex w-full items-center gap-1 max-sm:contents">
        <div
          className={`flex min-w-0 flex-1 max-sm:basis-full min-h-[calc(var(--control-height)+6px)] flex-wrap items-center gap-1 rounded-field border bg-base-200 px-1 py-0.5 text-sm focus-within:border-primary-edge ${
            searchError ? "border-red-500" : "border-line"
          }`}
        >
          {controls && (
            <button
              onClick={handleSearch}
              disabled={searchStatus === "loading"}
              className={`size-7 rounded-field p-1 hover:bg-hover hover:text-base-content ${
                searchStatus === "loading"
                  ? "text-content-faint"
                  : "text-content-soft"
              }`}
              title="Search"
              aria-label="Search"
            >
              <SearchIcon className="size-5" />
            </button>
          )}

          {/* Render icon to signify error */}
          {searchError && <CircleAlertIcon className="size-4 text-red-500" />}

          {/* Render tag pills */}
          {searchTags.map(
            (tag, index) =>
              editingTagIndex !== index && (
                <div
                  key={tag}
                  className={`flex h-row items-center gap-1 rounded-field px-2 text-sm ${
                    editingTagIndex === index
                      ? "bg-primary text-primary-content"
                      : "bg-base-300"
                  }`}
                  onClick={() => handleEditTag(index)}
                >
                  <TagLabel tag={tag} />
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveTag(tag);
                    }}
                    className="text-content-muted hover:text-base-content"
                  >
                    <XIcon className="size-4" />
                  </button>
                </div>
              ),
          )}

          {/* Input field */}
          <div className="flex min-w-[min(100%,14rem)] max-sm:min-w-28 grow items-center">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              onFocus={() => setHasFocus(true)}
              onBlur={() => setHasFocus(false)}
              placeholder={
                searchTags.length > 0 ? "Add tag..." : "Search tags..."
              }
              className="w-25 grow pl-1 focus:outline-hidden"
            />
          </div>
        </div>

        {controls && (
          <>
            <select
              value={searchSort}
              onChange={(e) =>
                setSearchSort(Number(e.target.value) as SortFilesBy)
              }
              className="h-control max-w-40 cursor-pointer rounded-field border-none px-2 text-sm text-content-soft hover:bg-hover max-sm:min-w-0 max-sm:flex-1 focus:border-primary-edge focus:outline-2 focus:outline-offset-0 focus:outline-primary-text"
              title={`Sorting by: ${sortFilesByEnumToString.get(searchSort)}`}
            >
              <option disabled={true}>Sort by...</option>
              {Array.from(sortFilesByEnumToString.entries()).map(
                ([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ),
              )}
            </select>

            <button
              onClick={toggleSearchDirection}
              className="flex size-control shrink-0 items-center justify-center rounded-field text-content-soft hover:bg-hover hover:text-base-content"
              title={
                searchAscending
                  ? "Currently sorting ascending (click to sort descending)"
                  : "Currently sorting descending (click to sort ascending)"
              }
            >
              {searchAscending ? (
                <ArrowDownWideNarrowIcon className="size-4.5" />
              ) : (
                <ArrowUpNarrowWideIcon className="size-4.5" />
              )}
            </button>

            <button
              onClick={toggleAutoSearch}
              className={`flex size-control shrink-0 items-center justify-center rounded-field hover:bg-hover ${
                autoSearch
                  ? "text-primary-text hover:text-primary-soft"
                  : "text-content-faint hover:text-content-muted"
              }`}
              title={
                autoSearch
                  ? "Auto-search enabled (click to disable)"
                  : "Auto-search disabled (click to enable)"
              }
            >
              <ZapIcon className="size-4.5" />
            </button>
          </>
        )}
      </div>

      {/* Suggestions dropdown */}
      {showSuggestions && (
        <div
          ref={suggestionsRef}
          className="absolute inset-x-0 z-10 mx-panel mt-1 max-h-60 overflow-y-auto rounded-field bg-base-300 shadow-popup"
        >
          {currentTagUI !== null
            ? currentTagUI.ui({
                addTag,
                close: () => {
                  setCurrentTagUI(null);
                  setSuggestions([]);
                  setShowSuggestions(false);
                },
              })
            : suggestions.map((suggestion, index) => (
                <div
                  key={suggestion.value}
                  className={`flex cursor-pointer items-center justify-between px-3 py-1 text-sm hover:bg-primary hover:text-primary-content ${
                    index === selectedSuggestionIndex
                      ? "bg-primary text-primary-content"
                      : ""
                  }`}
                  onClick={() => addTag(suggestion)}
                  onMouseEnter={() => setSelectedSuggestionIndex(index)}
                >
                  <TagLabel
                    tag={
                      input.trim().startsWith("-")
                        ? "-" + suggestion.value
                        : suggestion.value
                    }
                    selected={index === selectedSuggestionIndex}
                  />
                  {suggestion.count && (
                    <span
                      className={
                        index === selectedSuggestionIndex
                          ? ""
                          : "text-content-muted"
                      }
                    >
                      {suggestion.count}
                    </span>
                  )}
                </div>
              ))}
        </div>
      )}
    </div>
  );
};
