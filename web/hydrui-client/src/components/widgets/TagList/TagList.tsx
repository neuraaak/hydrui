import {
  ChevronDownIcon,
  MinusIcon,
  PencilIcon,
  PlusIcon,
  TagIcon,
} from "lucide-react";
import React, {
  CSSProperties,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { FileMetadata } from "@/api/types";
import { ContentUpdateAction } from "@/constants/contentUpdates";
import { REAL_TAG_SERVICES } from "@/constants/services";
import { useContextMenu } from "@/hooks/useContextMenu";
import { PHONE_QUERY, useMediaQuery } from "@/hooks/useMediaQuery";
import { client } from "@/store/apiStore";
import {
  SEARCH_PAGE_KEY,
  usePageActions,
  usePageStore,
} from "@/store/pageStore";
import { usePreferencesStore } from "@/store/preferencesStore";
import { useSearchStore } from "@/store/searchStore";
import { useServices } from "@/store/servicesStore";
import { useToastActions } from "@/store/toastStore";
import { useUIStateActions, useUIStateStore } from "@/store/uiStateStore";
import { getRowHeight } from "@/utils/appearance";
import { tagGroupColor } from "@/utils/tagColors";
import {
  countOffsetsBelow,
  getNamespace,
  getRowOffsets,
  getTagName,
  getTagRows,
  groupByNamespace,
} from "@/utils/tagGroups";

import TagInput from "../TagInput/TagInput";

interface TagSummary {
  value: string;
  count: number;
}

// Defines the amount of "scroll slack" used to compute item visibility for the
// render view. This combats scroll jank at the cost of making rendering more
// expensive.
const SCROLL_SLACK = 200;

// Number of files to process during tag counting before yielding.
const COUNT_YIELD_INTERVAL = 1000;

// Space between two groups of tags, in pixels.
const TAG_GROUP_GAP = 8;

async function getTagCounts(files: FileMetadata[], useDisplay: boolean) {
  const fileTagCounts = new Map<string, Set<number>>();

  for (const [i, file] of files.entries()) {
    if (i % COUNT_YIELD_INTERVAL === 0) {
      await new Promise((resolve) => setTimeout(resolve, 1));
    }
    if (file.tags) {
      for (const serviceObj of Object.values(file.tags)) {
        const tags = useDisplay
          ? serviceObj.display_tags
          : serviceObj.storage_tags;
        if (tags && tags[ContentUpdateAction.ADD]) {
          for (const tag of tags[ContentUpdateAction.ADD]) {
            if (!fileTagCounts.has(tag)) {
              fileTagCounts.set(tag, new Set());
            }
            fileTagCounts.get(tag)?.add(file.file_id);
          }
        }
      }
    }
  }

  return fileTagCounts;
}

async function getTagSummary(
  files: FileMetadata[],
  useDisplay: boolean,
): Promise<TagSummary[]> {
  const fileTagCounts = await getTagCounts(files, useDisplay);
  return Array.from(fileTagCounts.entries())
    .map(([value, fileIds]) => ({
      value,
      count: fileIds.size,
    }))
    .sort((a, b) => b.count - a.count);
}

function getScopeLabel(selectionCount: number): string {
  if (selectionCount === 0) return "on this page";
  return selectionCount === 1 ? "in 1 file" : `in ${selectionCount} files`;
}

function getEmptyMessage(isFiltered: boolean, isEmptySearch: boolean): string {
  if (isFiltered) return "No tags match the filter";
  return isEmptySearch ? "Enter tags to search" : "No tags found";
}

// TagList component to display tags of selected files or current view
function TagList({ style }: { style?: CSSProperties | undefined }) {
  const { showContextMenu } = useContextMenu();
  const selectedFilesByPage = usePageStore(
    (state) => state.selectedFilesByPage,
  );
  const services = useServices();
  const { setLastActiveTagService } = useUIStateActions();
  const [activeServiceKey, setActiveServiceKey] = useState<string | null>();
  const activePageKey = usePageStore((state) => state.activePageKey);
  const loadedFiles = usePageStore((state) => state.loadedFiles);
  const isLoadingFiles = usePageStore((state) => state.isLoadingFiles);
  const isLoadingPaused = usePageStore((state) => state.isLoadingPaused);
  const loadedFileCount = usePageStore((state) => state.loadedFileCount);
  const pageType = usePageStore((state) => state.pageType);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { setPage, setSelectedFiles, addVirtualPage, refreshFileMetadata } =
    usePageActions();
  const { addToast, removeToast } = useToastActions();
  const {
    actions: { addSearchTag },
    searchTags,
  } = useSearchStore();
  const {
    useVirtualViewport,
    appearance: { density },
    tagColors,
  } = usePreferencesStore();
  const rowHeight = getRowHeight(density, useMediaQuery(PHONE_QUERY));
  const selectedFiles = useMemo(() => {
    if (loadedFileCount) {
      // Dummy dependency. For performance reasons we re-use the same sparse
      // loadedFiles array during the load, so this useMemo needs some
      // dependency on something that will change when it might be updated.
    }
    // During load, loadedFiles is a sparse array. Even with strict indexing on,
    // TypeScript has soundness holes around things like Object.entries.
    // It's best to just condense the array here.
    return activePageKey &&
      selectedFilesByPage[activePageKey] &&
      selectedFilesByPage[activePageKey].length > 0
      ? loadedFiles.filter((f) =>
          selectedFilesByPage[activePageKey]?.includes(f.file_id),
        )
      : !isLoadingFiles
        ? loadedFiles
        : isLoadingPaused
          ? Object.values(loadedFiles)
          : [];
  }, [
    activePageKey,
    loadedFiles,
    selectedFilesByPage,
    isLoadingFiles,
    isLoadingPaused,
    loadedFileCount,
  ]);

  const selectionCount = activePageKey
    ? (selectedFilesByPage[activePageKey]?.length ?? 0)
    : 0;

  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [quickEdit, setQuickEdit] = useState<boolean>(false);
  const useDisplayTags = !quickEdit;

  const [tagCounts, setTagCounts] = useState<TagSummary[]>([]);
  const [tagFilter, setTagFilter] = useState("");

  const tagSummary = useMemo(() => {
    const filter = quickEdit ? "" : tagFilter.trim().toLowerCase();
    return groupByNamespace(
      filter
        ? tagCounts.filter((tag) => tag.value.toLowerCase().includes(filter))
        : tagCounts,
    );
  }, [tagCounts, tagFilter, quickEdit]);
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set());
  const isFiltering = !quickEdit && tagFilter.trim() !== "";
  // Every match of the filter shows, also in a collapsed group.
  const rows = useMemo(
    () => getTagRows(tagSummary, isFiltering ? undefined : collapsed),
    [tagSummary, collapsed, isFiltering],
  );
  const visibleTags = useMemo(
    () => rows.flatMap((row) => (row.isGroup ? [] : row.tag)),
    [rows],
  );
  const highestCount = useMemo(
    () => tagCounts.reduce((highest, tag) => Math.max(highest, tag.count), 1),
    [tagCounts],
  );
  const rowOffsets = useMemo(
    () => getRowOffsets(rows, rowHeight, TAG_GROUP_GAP),
    [rows, rowHeight],
  );

  const toggleGroup = (namespace: string) => {
    const next = new Set(collapsed);
    if (!next.delete(namespace)) next.add(namespace);
    setCollapsed(next);
  };

  const tagServices = useMemo(
    () =>
      Object.entries(services)
        .filter(([, service]) => REAL_TAG_SERVICES.has(service.type))
        .map(([key, service]) => ({ key, ...service }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [services],
  );

  useEffect(() => {
    let stale = false;
    getTagSummary(selectedFiles, useDisplayTags).then((summary) => {
      if (stale) return;
      setTagCounts(summary);
    });
    return () => {
      stale = true;
    };
  }, [selectedFiles, useDisplayTags]);

  const listRef = useRef<HTMLDivElement>(null);
  const [renderView, setRenderView] = useState({
    firstIndex: 0,
    lastIndex: rows.length,
  });

  let renderRows: typeof rows;
  if (useVirtualViewport) {
    renderRows = rows.slice(renderView.firstIndex, renderView.lastIndex);
  } else {
    renderRows = rows;
  }

  const handleRecalculateRenderView = useCallback(() => {
    if (!useVirtualViewport) return;
    if (!listRef.current) return;
    const rowCount = rowOffsets.length - 1;
    const viewTop = listRef.current.scrollTop - SCROLL_SLACK;
    const viewBottom =
      listRef.current.scrollTop +
      listRef.current.parentElement!.clientHeight +
      SCROLL_SLACK;
    setRenderView({
      firstIndex: Math.min(
        rowCount,
        Math.max(0, countOffsetsBelow(rowOffsets, viewTop) - 1),
      ),
      lastIndex: Math.min(rowCount, countOffsetsBelow(rowOffsets, viewBottom)),
    });
  }, [rowOffsets, useVirtualViewport]);

  useLayoutEffect(() => {
    const calculateRenderView = () => {
      handleRecalculateRenderView();
    };
    calculateRenderView();
    // ResizeObserver isn't supported in Servo yet, so let's have a fallback for now.
    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(calculateRenderView);
      if (listRef.current) {
        resizeObserver.observe(listRef.current);
      }
    } else {
      window.addEventListener("resize", calculateRenderView);
    }
    return () => {
      if (resizeObserver) {
        resizeObserver.disconnect();
      } else {
        window.removeEventListener("resize", calculateRenderView);
      }
    };
  }, [handleRecalculateRenderView]);

  const handleTagClick = useCallback(
    (tag: string, event: React.MouseEvent) => {
      // Handle multi-select with Shift or Ctrl/Cmd
      if (event.shiftKey) {
        // Select range of tags
        const tagIndex = visibleTags.findIndex((t) => t.value === tag);
        const lastSelectedTagIndex = visibleTags.findIndex(
          (t) => t.value === selectedTags[selectedTags.length - 1],
        );

        if (lastSelectedTagIndex !== -1) {
          const start = Math.min(tagIndex, lastSelectedTagIndex);
          const end = Math.max(tagIndex, lastSelectedTagIndex);

          const tagsInRange = visibleTags
            .slice(start, end + 1)
            .map((t) => t.value);

          setSelectedTags([...new Set([...selectedTags, ...tagsInRange])]);
        } else {
          setSelectedTags([tag]);
        }
      } else if (event.ctrlKey || event.metaKey) {
        // Toggle tag selection
        if (selectedTags.includes(tag)) {
          setSelectedTags(selectedTags.filter((t) => t !== tag));
        } else {
          setSelectedTags([...selectedTags, tag]);
        }
      } else {
        // Single selection
        setSelectedTags([tag]);
      }
    },
    [visibleTags, selectedTags, setSelectedTags],
  );

  // Add tag to search
  const handleAddTagToSearch = useCallback(
    (tag: string) => {
      if (!searchTags.includes(tag)) {
        addSearchTag(tag);
      }
    },
    [searchTags, addSearchTag],
  );

  // Add selected tags to search
  const handleAddSelectedToSearch = useCallback(() => {
    for (const tag of selectedTags) {
      if (!searchTags.includes(tag)) {
        addSearchTag(tag);
      }
    }
    // Clear selection after adding
    setSelectedTags([]);
    setPage(SEARCH_PAGE_KEY, "search");
  }, [searchTags, addSearchTag, selectedTags, setSelectedTags, setPage]);

  const handleOpenTagsInNewPage = useCallback(
    async (tags: string[]) => {
      let abortController: AbortController | null = null;
      if (typeof AbortController !== "undefined") {
        abortController = new AbortController();
      }
      const toast = addToast("Searching for files with tags...", "info", {
        duration: false,
        actions: [
          {
            label: "Cancel",
            variant: "danger",
            callback: () => {
              abortController?.abort();
              removeToast(toast);
            },
          },
        ],
      });
      const results = await client.searchFiles(
        { tags },
        abortController?.signal,
      );
      removeToast(toast);
      if (abortController?.signal.aborted) {
        return;
      }
      // Open a new virtual page with the results
      const pageKey = tags.join(" ");
      addVirtualPage(pageKey, {
        name: "files (" + results.file_ids.length + ")",
        fileIds: results.file_ids,
      });
      setPage(pageKey, "virtual");
    },
    [setPage, addVirtualPage, addToast, removeToast],
  );

  const handleSelectFilesWithTag = useCallback(
    (tag: string) => {
      if (!activePageKey) {
        return;
      }
      setSelectedFiles(
        activePageKey,
        loadedFiles
          .filter((f) => {
            if (!f.tags) {
              return false;
            }
            for (const serviceObj of Object.values(f.tags)) {
              if (
                serviceObj.display_tags?.[ContentUpdateAction.ADD]?.includes(
                  tag,
                )
              ) {
                return true;
              }
              if (
                serviceObj.storage_tags?.[ContentUpdateAction.ADD]?.includes(
                  tag,
                )
              ) {
                return true;
              }
            }
            return false;
          })
          .map((f) => f.file_id),
      );
    },
    [setSelectedFiles, activePageKey, loadedFiles],
  );

  const handleContextMenu = useCallback(
    (event: React.MouseEvent, tag: string) => {
      // Prevent the default context menu
      event.preventDefault();

      // If the tag isn't selected, select it.
      if (!selectedTags.includes(tag)) {
        setSelectedTags([tag]);
      }

      showContextMenu(event, [
        ...(selectedTags.length > 1
          ? [
              {
                id: "add-tags-to-search",
                label: "Add tags to search",
                onClick: () => handleAddSelectedToSearch(),
              },
            ]
          : []),
        {
          id: "add-tag-to-search",
          label: `Add tag ${tag} to search`,
          onClick: () => handleAddTagToSearch(tag),
        },
        {
          id: "open-tags-in-new-tab",
          label: `Open ${selectedTags.length > 1 ? "tags" : `tag ${tag}`} in new tab`,
          onClick: () =>
            handleOpenTagsInNewPage(
              selectedTags.length > 1 ? selectedTags : [tag],
            ),
        },
        {
          id: "divider",
          divider: true,
          label: "",
        },
        {
          id: "select-files-with-tag",
          label: `Select files with tag ${tag}`,
          onClick: () => handleSelectFilesWithTag(tag),
        },
      ]);
    },
    [
      handleAddSelectedToSearch,
      handleAddTagToSearch,
      handleOpenTagsInNewPage,
      handleSelectFilesWithTag,
      selectedTags,
      showContextMenu,
    ],
  );

  const handleAddTag = useCallback(
    async (tag: string) => {
      try {
        setIsSubmitting(true);
        if (!activeServiceKey) return;
        if (tag.trim() === "") return;
        await client.editTags(
          selectedFiles.map((f) => f.file_id),
          {
            [activeServiceKey]: {
              [ContentUpdateAction.ADD]: [tag],
            },
          },
        );
        await refreshFileMetadata(selectedFiles.map((f) => f.file_id));
      } finally {
        setIsSubmitting(false);
      }
    },
    [selectedFiles, activeServiceKey, refreshFileMetadata],
  );

  const handleRemoveTag = useCallback(
    async (tag: string) => {
      try {
        setIsSubmitting(true);
        if (!activeServiceKey) return;
        if (tag.trim() === "") return;
        await client.editTags(
          selectedFiles.map((f) => f.file_id),
          {
            [activeServiceKey]: {
              [ContentUpdateAction.DELETE]: [tag],
            },
          },
        );
        await refreshFileMetadata(selectedFiles.map((f) => f.file_id));
      } finally {
        setIsSubmitting(false);
      }
    },
    [selectedFiles, activeServiceKey, refreshFileMetadata],
  );

  const handleTagInput = useCallback(
    (tags: string[]) => {
      const newTag = tags[tags.length - 1];
      if (newTag) {
        handleAddTag(newTag);
      }
    },
    [handleAddTag],
  );

  useEffect(() => {
    if (quickEdit) {
      const lastActiveTagService =
        useUIStateStore.getState().lastActiveTagService;
      const serviceToUse =
        lastActiveTagService &&
        tagServices.some((service) => service.key === lastActiveTagService)
          ? lastActiveTagService
          : tagServices[0]?.key;
      setActiveServiceKey(serviceToUse);
    } else {
      if (activeServiceKey) {
        setLastActiveTagService(activeServiceKey);
        setActiveServiceKey(null);
      }
    }
  }, [quickEdit, tagServices, activeServiceKey, setLastActiveTagService]);

  return (
    <div
      className="flex shrink-0 flex-col overflow-hidden rounded-box border border-line bg-base-100 pt-panel"
      style={style}
    >
      <div className="mb-2 flex items-center justify-between gap-2 px-panel">
        <h3 className="truncate text-sm leading-5 font-semibold text-base-content">
          Tags{" "}
          <span className="font-normal text-content-muted">
            {getScopeLabel(selectionCount)}
          </span>
        </h3>
        <button
          type="button"
          className="flex h-row shrink-0 items-center gap-1.5 rounded-field border border-line bg-base-300 px-2.5 text-sm text-base-content hover:bg-hover aria-pressed:bg-primary aria-pressed:text-primary-content"
          aria-pressed={quickEdit}
          onClick={() => setQuickEdit(!quickEdit)}
        >
          <PencilIcon className="size-3.5" />
          {quickEdit ? "Done" : "Edit"}
        </button>
      </div>
      {quickEdit && activeServiceKey ? (
        <div className="relative mx-panel -mt-2">
          <TagInput
            serviceKey={activeServiceKey}
            value={[]}
            onChange={handleTagInput}
            disabled={isSubmitting}
          />
        </div>
      ) : (
        <label className="mx-panel mb-2 flex h-control shrink-0 items-center gap-2 rounded-field border border-line bg-base-200 px-2.5 text-sm text-content-muted focus-within:border-primary-edge">
          <TagIcon className="size-3.5 shrink-0" />
          <input
            type="search"
            className="min-w-0 flex-1 text-base-content focus:outline-hidden"
            placeholder="Filter tags"
            aria-label="Filter tags"
            value={tagFilter}
            onChange={(e) => setTagFilter(e.currentTarget.value)}
          />
        </label>
      )}

      {!isLoadingPaused && isLoadingFiles && selectedFiles.length === 0 ? (
        <div className="flex grow items-center justify-center py-4">
          <div className="loading size-8 loading-spinner text-content-muted"></div>
        </div>
      ) : (
        <div
          className="grow overflow-y-auto px-[calc(var(--panel-padding)-6px)] pb-2"
          ref={listRef}
          onScroll={handleRecalculateRenderView}
        >
          {isLoadingFiles && isLoadingPaused ? (
            <div className="sticky top-0 mb-2 flex items-center justify-between rounded-field bg-base-300 p-2 text-sm text-content-soft [&_button]:ml-auto [&_button]:cursor-pointer [&_button]:rounded-field [&_button]:bg-edge [&_button]:px-2 [&_button]:py-1 [&_button]:text-xs [&_button]:text-base-content [&_button]:hover:bg-content-faint [&_button]:hover:text-base-content [&_button]:active:bg-base-300 [&_span]:mr-2">
              <span>
                The tag list may be incomplete because metadata loading is
                paused.
              </span>
              <button
                onClick={() =>
                  usePageStore.getState().actions.setIsLoadingPaused(false)
                }
              >
                Resume
              </button>
            </div>
          ) : undefined}
          {tagSummary.length === 0 ? (
            <div className="py-4 text-center text-sm text-content-muted">
              {getEmptyMessage(
                tagCounts.length > 0,
                pageType === "search" && searchTags.length === 0,
              )}
            </div>
          ) : (
            <ul>
              {useVirtualViewport && (
                <li
                  style={{
                    visibility: "hidden",
                    height: rowOffsets[renderView.firstIndex],
                    margin: "0px",
                    padding: "0px",
                  }}
                ></li>
              )}
              {renderRows.map((row, index) => {
                const namespace = row.isGroup
                  ? row.namespace
                  : getNamespace(row.tag.value);
                const color = tagGroupColor(namespace, tagColors);
                if (row.isGroup) {
                  return (
                    <TagGroupHeader
                      key={`group ${namespace}`}
                      name={namespace || "general"}
                      size={row.size}
                      color={color}
                      expanded={isFiltering || !collapsed.has(namespace)}
                      hasGap={index > 0}
                      onToggle={() => toggleGroup(namespace)}
                    />
                  );
                }
                const { tag } = row;
                return (
                  <TagListEntry
                    key={tag.value}
                    color={color}
                    share={tag.count / highestCount}
                    tag={tag.value}
                    count={tag.count}
                    totalCount={selectedFiles.length}
                    selectedTags={selectedTags}
                    handleTagClick={handleTagClick}
                    handleContextMenu={handleContextMenu}
                    handleAddTag={handleAddTag}
                    handleRemoveTag={handleRemoveTag}
                    quickEdit={quickEdit}
                  />
                );
              })}
              {useVirtualViewport && (
                <li
                  style={{
                    visibility: "hidden",
                    height:
                      (rowOffsets[rows.length] ?? 0) -
                      (rowOffsets[renderView.lastIndex] ?? 0),
                    margin: "0px",
                    padding: "0px",
                  }}
                ></li>
              )}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function TagGroupHeader({
  name,
  size,
  color,
  expanded,
  hasGap,
  onToggle,
}: Readonly<{
  name: string;
  size: number;
  color: string;
  expanded: boolean;
  hasGap: boolean;
  onToggle: () => void;
}>) {
  return (
    <li style={hasGap ? { marginTop: TAG_GROUP_GAP } : undefined}>
      <button
        type="button"
        className="group flex h-row w-full items-center gap-2 rounded-field px-1.5 text-left text-xs font-medium text-content-muted hover:text-base-content focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-text"
        aria-expanded={expanded}
        onClick={onToggle}
      >
        <span
          className="size-2 shrink-0 rounded-[3px]"
          style={{ backgroundColor: color }}
        />
        <span className="truncate">{name}</span>
        <ChevronDownIcon
          className={`size-3.5 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 ${expanded ? "" : "-rotate-90 opacity-100"}`}
        />
        <span className="ml-auto font-normal tabular-nums">{size}</span>
      </button>
    </li>
  );
}

interface TagListEntryProps {
  tag: string;
  color: string;
  // Part of the row that the bar behind the tag fills, from 0 to 1
  share: number;
  count: number;
  totalCount: number;
  selectedTags: string[];
  handleTagClick: (tag: string, event: React.MouseEvent) => void;
  handleContextMenu: (event: React.MouseEvent, tag: string) => void;
  handleAddTag: (tag: string) => void;
  handleRemoveTag: (tag: string) => void;
  quickEdit: boolean;
}

const TagListEntry: React.FC<TagListEntryProps> = React.memo(
  function TagListEntry({
    tag,
    color,
    share,
    count,
    totalCount,
    selectedTags,
    handleTagClick,
    handleContextMenu,
    handleAddTag,
    handleRemoveTag,
    quickEdit,
  }: TagListEntryProps) {
    const handleClick = useCallback(
      (e: React.MouseEvent) => {
        handleTagClick(tag, e);
        e.stopPropagation();
        e.preventDefault();
      },
      [handleTagClick, tag],
    );

    const handleContextMenuClick = useCallback(
      (e: React.MouseEvent) => {
        handleContextMenu(e, tag);
        e.stopPropagation();
        e.preventDefault();
      },
      [handleContextMenu, tag],
    );

    const isSelected = selectedTags.includes(tag);

    return (
      <li
        className={`relative isolate flex h-row cursor-pointer items-center rounded-field px-1.5 text-sm leading-5 ${isSelected ? "bg-primary text-primary-content" : "hover:bg-hover"}`}
        onContextMenu={handleContextMenuClick}
        tabIndex={0}
        title={tag}
      >
        {!isSelected && (
          <span
            className="absolute inset-y-0.5 left-0 -z-10 rounded-r-[4px] opacity-15"
            style={{ width: `${share * 100}%`, backgroundColor: color }}
          />
        )}
        <button
          type="button"
          className="grow truncate text-left"
          tabIndex={-1}
          onClick={handleClick}
        >
          <span style={isSelected ? undefined : { color }}>
            {/* The header of the group already shows the namespace. */}
            {getTagName(tag)}
          </span>
        </button>
        <span
          className={`text-xs tabular-nums ${isSelected ? "" : "text-content-muted"}`}
        >
          {count}
        </span>
        {quickEdit ? (
          <>
            <button
              className="ml-2 size-4 opacity-50 enabled:hover:opacity-100 disabled:cursor-not-allowed disabled:opacity-25"
              disabled={count === totalCount}
              onClick={() => handleAddTag(tag)}
            >
              <PlusIcon></PlusIcon>
            </button>
            <button
              className="ml-2 size-4 opacity-50 enabled:hover:opacity-100 disabled:cursor-not-allowed disabled:opacity-25"
              onClick={() => handleRemoveTag(tag)}
            >
              <MinusIcon></MinusIcon>
            </button>
          </>
        ) : undefined}
      </li>
    );
  },
);
export default TagList;
