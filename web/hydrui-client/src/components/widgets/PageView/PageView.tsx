import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CircleAlertIcon,
  CircleMinusIcon,
  DownloadIcon,
  ExternalLinkIcon,
  FileIcon,
  LinkIcon,
  PlusIcon,
  RefreshCwIcon,
  SearchIcon,
  Share2Icon,
  SquarePenIcon,
  TagIcon,
  Trash2Icon,
  Undo2Icon,
  UploadIcon,
  WrenchIcon,
} from "lucide-react";
import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ErrorBoundary } from "react-error-boundary";

import { FileMetadata } from "@/api/types";
import BatchAutoTagModal from "@/components/modals/BatchAutoTagModal/BatchAutoTagModal";
import ConfirmModal from "@/components/modals/ConfirmModal/ConfirmModal";
import EditNotesModal from "@/components/modals/EditNotesModal/EditNotesModal";
import EditTagsModal from "@/components/modals/EditTagsModal/EditTagsModal";
import EditUrlsModal from "@/components/modals/EditUrlsModal/EditUrlsModal";
import ExpressionFilterModal from "@/components/modals/ExpressionFilterModal/ExpressionFilterModal";
import ExpressionSortModal from "@/components/modals/ExpressionSortModal/ExpressionSortModal";
import FileViewerModal from "@/components/modals/FileViewerModal/FileViewerModal";
import ImportUrlsModal from "@/components/modals/ImportUrlsModal/ImportUrlsModal";
import TokenPassingModal from "@/components/modals/TokenPassingModal/TokenPassingModal";
import Crash from "@/components/widgets/Crash/Crash";
import PushButton from "@/components/widgets/PushButton/PushButton";
import ScrollView from "@/components/widgets/ScrollView/ScrollView";
import { HydrusFileType, filetypeEnumToExt } from "@/constants/filetypes";
import { renderDispatch } from "@/file/renderers";
import { useContextMenu } from "@/hooks/useContextMenu";
import useLongPress from "@/hooks/useLongPress";
import { useShortcut } from "@/hooks/useShortcut";
import { client } from "@/store/apiStore";
import { MenuItem, useContextMenuStore } from "@/store/contextMenuStore";
import { usePageStore } from "@/store/pageStore";
import { usePreferencesStore } from "@/store/preferencesStore";
import { useSearchStore } from "@/store/searchStore";
import { useToastStore } from "@/store/toastStore";
import { GRID_GAP, GRID_PADDING } from "@/utils/appearance";
import { isServerMode } from "@/utils/modes";

import { PageSearchBar } from "./PageSearchBar";
import { FileRowHeader } from "./FileRow";
import { FileTile } from "./FileTile";
import LayoutSwitch from "./LayoutSwitch";
import QuickFilterBar from "./QuickFilterBar";
import SelectionActions from "./SelectionActions";
import {
  createGridLayout,
  createMosaicLayout,
  createTableLayout,
  getIndexRange,
  getIndicesInRect,
  getNeighbor,
} from "./fileLayout";
import {
  createSelectionIndex,
  getSelectionOverflow,
  getSelectionScrollTarget,
  getViewerExitSelection,
  selectionIncludesIndex,
} from "./selectionNavigation";
import { useQuickFilter } from "./quickFilters";

// Defines the amount of "scroll slack" used to compute item visibility for the
// render view. This combats scroll jank at the cost of making rendering more
// expensive.
const SCROLL_SLACK = 200;

// Sizes of the table, in pixels.
const TABLE_ROW_HEIGHT = 48;
const TABLE_HEADER_HEIGHT = 36;

// Height that the floating actions hide at the end of the page, in pixels.
const SELECTION_ACTIONS_SPACE = 64;

// On a phone, the thumbnails are closer to each other. In pixels.
const NARROW_GRID_WIDTH = 500;
const NARROW_GRID_GAP = 8;
// Part of the thumbnail size that is used on a phone.
const NARROW_GRID_SCALE = 0.65;

const getFileRatio = (file: FileMetadata | undefined) =>
  file?.width && file.height ? file.width / file.height : undefined;

// Referentially stable empty array.
const EMPTY_ARRAY: never[] = [];

interface PageViewProps {
  pageKey: string;
}

const PageViewImpl: React.FC<PageViewProps> = ({ pageKey }) => {
  const {
    actions: {
      addVirtualPage,
      setPage,
      setSelectedFiles,
      addSelectedFiles,
      clearSelectedFiles,
      updatePageContents,
      refreshPage,
      setActiveFileId,
      markActiveFileAsBetter,
      addFilesToPage,
      removeFilesFromPage,
      archiveFiles,
      unarchiveFiles,
      deleteFiles,
      undeleteFiles,
    },
    selectedFilesByPage,
    activeFileByPage,
    fileIds: pageFileIds,
    fileIdToIndex: pageFileIdToIndex,
    loadedFiles: pageLoadedFiles,
    metadataLoadController,
    isLoadingFiles,
    loadedFileCount,
    error,
    pageType,
    pageName,
  } = usePageStore();

  const {
    fileLayout,
    thumbnailSize,
    useVirtualViewport,
    allowTokenPassing,
    appearance: { density },
  } = usePreferencesStore();

  const {
    actions: { addToast, removeToast, updateToastProgress },
  } = useToastStore();
  const { searchStatus, searchTags, searchError } = useSearchStore();
  const { showContextMenu } = useContextMenu();

  const gridRef = useRef<HTMLDivElement>(null);
  const [, setFocusedFileId] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const inverseSelection = useRef(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(
    null,
  );
  const [dragEnd, setDragEnd] = useState<{ x: number; y: number } | null>(null);
  const dragStartSelectionRef = useRef<number[]>([]);

  // Modal state
  const [modalIndex, setModalIndex] = useState<number>(-1);
  const [showEditTagsModal, setShowEditTagsModal] = useState(false);
  const [showEditUrlsModal, setShowEditUrlsModal] = useState(false);
  const [showEditNotesModal, setShowEditNotesModal] = useState(false);
  const [showImportUrlsModal, setShowImportUrlsModal] = useState(false);
  const [showTokenPassingModal, setShowTokenPassingModal] = useState(false);
  const [showBatchAutotagModal, setShowBatchAutotagModal] = useState(false);
  const [showConfirmDeleteModal, setShowConfirmDeleteModal] = useState(false);
  const [showExpressionFilterModal, setShowExpressionFilterModal] =
    useState(false);
  const [showExpressionSortModal, setShowExpressionSortModal] = useState(false);
  const [tagEditFiles, setTagEditFiles] = useState<FileMetadata[]>([]);
  const [urlEditFiles, setUrlEditFiles] = useState<FileMetadata[]>([]);
  const [batchAutotagFiles, setBatchAutotagFiles] = useState<FileMetadata[]>(
    [],
  );
  const [editNotesFile, setEditNotesFile] = useState<FileMetadata | null>(null);
  const [deleteFileIds, setDeleteFileIds] = useState<number[]>([]);
  const inModal =
    modalIndex !== -1 ||
    showEditTagsModal ||
    showEditUrlsModal ||
    showEditNotesModal ||
    showImportUrlsModal ||
    showTokenPassingModal ||
    showBatchAutotagModal ||
    showConfirmDeleteModal ||
    showExpressionFilterModal ||
    showExpressionSortModal;

  // From here on, the files of the page are the ones that match the filter.
  const {
    filterId,
    setFilterId,
    counts: filterCounts,
    view: { fileIds, fileIdToIndex, loadedFiles },
  } = useQuickFilter({
    pageKey,
    fileIds: pageFileIds,
    fileIdToIndex: pageFileIdToIndex,
    loadedFiles: pageLoadedFiles,
    loadedFileCount,
    isFrozen: inModal,
  });
  const [renderView, setRenderView] = useState({
    firstIndex: 0,
    lastIndex: 0,
  });
  const [selectionOverflow, setSelectionOverflow] = useState({
    above: 0,
    below: 0,
  });
  const pendingViewerSelectionRef = useRef<number | null>(null);

  const selectedFiles = selectedFilesByPage[pageKey] || EMPTY_ARRAY;
  const activeFileId = activeFileByPage[pageKey];
  const selectionIndex = useMemo(
    () =>
      createSelectionIndex(
        selectedFiles,
        fileIdToIndex,
        selectedFiles === fileIds,
      ),
    [fileIdToIndex, fileIds, selectedFiles],
  );
  const isFileSelected = useCallback(
    (fileId: number) => {
      const index = fileIdToIndex.get(fileId);
      return (
        index !== undefined && selectionIncludesIndex(selectionIndex, index)
      );
    },
    [fileIdToIndex, selectionIndex],
  );

  const archiveFilesById = useCallback(
    async (files: number[]) => {
      try {
        await archiveFiles(files);
      } catch (e) {
        addToast(`Error archiving files: ${e}`, "error");
      }
    },
    [addToast, archiveFiles],
  );

  const unarchiveFilesById = useCallback(
    async (files: number[]) => {
      try {
        await unarchiveFiles(files);
      } catch (e) {
        addToast(`Error unarchiving files: ${e}`, "error");
      }
    },
    [addToast, unarchiveFiles],
  );

  const deleteFilesById = useCallback((files: number[]) => {
    setDeleteFileIds(files);
    setShowConfirmDeleteModal(true);
  }, []);

  const performDelete = useCallback(async () => {
    setShowConfirmDeleteModal(false);
    try {
      await deleteFiles(deleteFileIds);
    } catch (e) {
      addToast(`Error deleting files: ${e}`, "error");
    }
  }, [addToast, deleteFileIds, deleteFiles]);

  const undeleteFilesById = useCallback(
    async (files: number[]) => {
      try {
        await undeleteFiles(files);
      } catch (e) {
        addToast(`Error undeleting files: ${e}`, "error");
      }
    },
    [addToast, undeleteFiles],
  );

  const selectAllFiles = useCallback(() => {
    setSelectedFiles(pageKey, fileIds);
  }, [fileIds, pageKey, setSelectedFiles]);

  const changeFilter = (id: string | null) => {
    setFilterId(id);
    if (gridRef.current) gridRef.current.scrollTop = 0;
  };

  // A file that stops matching the filter also leaves the selection, so that
  // actions only apply to files in view.
  useEffect(() => {
    if (filterId === null || inModal) return;
    const visibleFiles = selectedFiles.filter((id) => fileIdToIndex.has(id));
    if (visibleFiles.length === selectedFiles.length) return;
    setSelectedFiles(pageKey, visibleFiles, { offerRestore: false });
    if (activeFileId && !fileIdToIndex.has(activeFileId)) {
      setActiveFileId(pageKey, visibleFiles[0] ?? null);
    }
  }, [
    activeFileId,
    fileIdToIndex,
    filterId,
    inModal,
    pageKey,
    selectedFiles,
    setActiveFileId,
    setSelectedFiles,
  ]);

  const findSimilarFiles = async (distance: number) => {
    const selectedFiles = selectedFilesByPage[pageKey] || [];
    const selectedFileHashes = metadataLoadController
      ? (await metadataLoadController.demandFetchMetadata(selectedFiles)).map(
          (f) => f.hash,
        )
      : loadedFiles.filter((f) => isFileSelected(f.file_id)).map((f) => f.hash);
    const query =
      "system:similar to " +
      selectedFileHashes.join(", ") +
      " with distance of " +
      distance;
    let abortController: AbortController | null = null;
    if (typeof AbortController !== "undefined") {
      abortController = new AbortController();
    }
    const toast = addToast("Searching for similar files...", "info", {
      duration: false,
      actions: [
        {
          variant: "danger",
          label: "Cancel",
          callback: () => {
            abortController?.abort();
            removeToast(toast);
          },
        },
      ],
    });
    const results = await client.searchFiles(
      { tags: [query] },
      abortController?.signal,
    );
    removeToast(toast);
    if (abortController?.signal.aborted) {
      return;
    }
    // Open a new virtual page with the results
    addVirtualPage(query, {
      name: "files (" + results.file_ids.length + ")",
      fileIds: results.file_ids,
    });
    setPage(query, "virtual");
  };

  useShortcut(
    useMemo(
      () =>
        inModal
          ? {}
          : {
              "Control+a": selectAllFiles,
              Delete: () => deleteFilesById(selectedFiles),
              F7: () => archiveFilesById(selectedFiles),
            },
      [
        inModal,
        selectAllFiles,
        deleteFilesById,
        archiveFilesById,
        selectedFiles,
      ],
    ),
  );

  const viewMenuItems: MenuItem[] = [
    {
      id: "select-all",
      label: "Select All",
      onClick: selectAllFiles,
    },
    {
      id: "divider5",
      divider: true,
      label: "",
    },
    {
      id: "import-url",
      label: "Import URL",
      icon: <UploadIcon />,
      onClick: () => {
        setShowImportUrlsModal(true);
      },
    },
    {
      id: "refresh",
      label: "Refresh",
      icon: <RefreshCwIcon />,
      onClick: () => {
        refreshPage(pageKey, pageType);
      },
    },
  ];

  const viewUtilityMenuItems: MenuItem[] = [
    {
      id: "expr-filter",
      label: "Filter View with Expression...",
      onClick: () => {
        setShowExpressionFilterModal(true);
      },
    },
    {
      id: "expr-sort",
      label: "Sort View with Expression...",
      onClick: () => {
        setShowExpressionSortModal(true);
      },
    },
  ];

  const viewMenuWithUtilityItems: MenuItem[] = [
    {
      id: "utilities",
      label: "Utilities",
      icon: <WrenchIcon />,
      items: [...viewUtilityMenuItems],
    },
    {
      id: "divider6",
      divider: true,
      label: "",
    },
    ...viewMenuItems,
  ];

  const [gridWidth, setGridWidth] = useState(0);
  const isNarrow = gridWidth < NARROW_GRID_WIDTH;
  const gapSize = isNarrow
    ? Math.min(GRID_GAP[density], NARROW_GRID_GAP)
    : GRID_GAP[density];
  const tileSize = isNarrow
    ? Math.round(thumbnailSize * NARROW_GRID_SCALE)
    : thumbnailSize;
  const gridPadding = isNarrow
    ? Math.min(GRID_PADDING[density], NARROW_GRID_GAP)
    : GRID_PADDING[density];

  // The metadata loads into the same array, so only the count tells that more
  // proportions are known.
  const ratiosVersion = fileLayout === "mosaic" ? loadedFileCount : 0;
  const layout = useMemo(() => {
    switch (fileLayout) {
      case "mosaic":
        return createMosaicLayout(
          fileIds.length,
          gridWidth,
          tileSize,
          gapSize,
          gridPadding,
          (index) => getFileRatio(loadedFiles[index]),
        );
      case "table":
        return createTableLayout(
          fileIds.length,
          gridWidth,
          TABLE_ROW_HEIGHT,
          TABLE_HEADER_HEIGHT,
        );
      default:
        return createGridLayout(
          fileIds.length,
          gridWidth,
          tileSize,
          gapSize,
          gridPadding,
        );
    }
  }, [
    fileIds,
    fileLayout,
    gapSize,
    gridPadding,
    gridWidth,
    loadedFiles,
    ratiosVersion,
    tileSize,
  ]);

  const updateSelectionOverflow = useCallback(() => {
    const grid = gridRef.current;
    if (!grid) return;

    const nextOverflow = getSelectionOverflow({
      selectionIndex,
      layout,
      scrollTop: grid.scrollTop,
      viewportHeight: grid.clientHeight,
    });
    setSelectionOverflow((currentOverflow) =>
      currentOverflow.above === nextOverflow.above &&
      currentOverflow.below === nextOverflow.below
        ? currentOverflow
        : nextOverflow,
    );
  }, [layout, selectionIndex]);

  const scrollToSelectionEdge = useCallback(
    (edge: "top" | "bottom") => {
      const grid = gridRef.current;
      if (!grid) return;

      const target = getSelectionScrollTarget(
        edge,
        { selectionIndex, layout },
        grid.clientHeight,
      );
      if (target === null) return;

      const scrollTop = Math.min(
        target,
        Math.max(0, grid.scrollHeight - grid.clientHeight),
      );
      if (typeof grid.scrollTo === "function") {
        grid.scrollTo({ top: scrollTop, behavior: "smooth" });
      } else {
        grid.scrollTop = scrollTop;
        updateSelectionOverflow();
      }
    },
    [layout, selectionIndex, updateSelectionOverflow],
  );

  const updateRenderView = useCallback(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const nextView = useVirtualViewport
      ? getIndexRange(
          layout,
          grid.scrollTop - SCROLL_SLACK,
          grid.scrollTop + grid.clientHeight + SCROLL_SLACK,
        )
      : { firstIndex: 0, lastIndex: layout.length };
    setRenderView((currentView) =>
      currentView.firstIndex === nextView.firstIndex &&
      currentView.lastIndex === nextView.lastIndex
        ? currentView
        : nextView,
    );
  }, [layout, useVirtualViewport]);

  // Keep the first visible file in place when the other files move, because of
  // the size of the thumbnails or of proportions that just loaded.
  const previousLayoutRef = useRef({ layout, fileIds });
  // Position of the last scroll. The browser already moves the view itself when
  // the files get shorter than it.
  const scrollTopRef = useRef(0);
  // The same file serves until the user scrolls, or it would drift up row by
  // row while the size changes.
  const anchorRef = useRef({ index: 0, scrolled: 0, scrollTop: -1 });
  useLayoutEffect(() => {
    const previous = previousLayoutRef.current;
    previousLayoutRef.current = { layout, fileIds };
    const grid = gridRef.current;
    const scrollTop = scrollTopRef.current;
    if (
      !grid ||
      scrollTop === 0 ||
      previous.layout === layout ||
      previous.fileIds !== fileIds ||
      fileIds.length === 0
    ) {
      return;
    }
    const anchor = anchorRef.current;
    if (anchor.scrollTop !== scrollTop) {
      const row = previous.layout.rowAt(scrollTop);
      anchor.index = previous.layout.rowStart(row);
      const { top, height } = previous.layout.bounds(anchor.index);
      anchor.scrolled = (scrollTop - top) / height;
    }
    const { top, height } = layout.bounds(anchor.index);
    grid.scrollTop = top + anchor.scrolled * height;
    scrollTopRef.current = grid.scrollTop;
    anchor.scrollTop = grid.scrollTop;
  }, [layout, fileIds]);

  useLayoutEffect(() => {
    const measure = () => {
      if (gridRef.current) setGridWidth(gridRef.current.clientWidth);
      updateRenderView();
      updateSelectionOverflow();
    };

    measure();

    // ResizeObserver isn't supported in Servo yet, so let's have a fallback for now.
    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(measure);
      if (gridRef.current) {
        resizeObserver.observe(gridRef.current);
      }
    } else {
      window.addEventListener("resize", measure);
    }

    return () => {
      if (resizeObserver) {
        resizeObserver.disconnect();
      } else {
        window.removeEventListener("resize", measure);
      }
    };
  }, [updateRenderView, updateSelectionOverflow]);

  // Reprioritize metadata loading when scrolling w/ debounce
  useEffect(() => {
    function reprioritizeRenderView() {
      if (!metadataLoadController) {
        return;
      }
      metadataLoadController.reprioritize(
        fileIds.slice(renderView.firstIndex, renderView.lastIndex),
      );
    }
    if (!metadataLoadController) {
      return;
    }
    const timeout = setTimeout(reprioritizeRenderView, 1000);
    return () => {
      clearTimeout(timeout);
    };
  }, [
    fileIds,
    metadataLoadController,
    renderView.firstIndex,
    renderView.lastIndex,
  ]);

  // Reprioritize metadata loading when trying to load a file modal
  useEffect(() => {
    if (!metadataLoadController) {
      return;
    }
    if (modalIndex === -1 || fileIds[modalIndex] === undefined) {
      return;
    }
    metadataLoadController.reprioritize([fileIds[modalIndex]]);
  }, [metadataLoadController, modalIndex, fileIds]);

  // Handle drag and drop
  useEffect(() => {
    const handleDrop = async (event: DragEvent) => {
      event.preventDefault();
      for (const file of event.dataTransfer!.files) {
        let abortController: AbortController | null = null;
        if (typeof AbortController !== "undefined") {
          abortController = new AbortController();
        }
        const toastId = addToast(`Uploading ${file.name}...`, "info", {
          duration: false,
          actions: [
            {
              variant: "danger",
              label: "Cancel",
              callback: () => {
                abortController?.abort();
                removeToast(toastId);
              },
            },
          ],
        });
        try {
          const response = await client.uploadFile(
            file,
            (progress) => {
              updateToastProgress(toastId, progress);
            },
            abortController?.signal,
          );
          addToast(
            `Uploaded ${file.name}${response.note ? `: ${response.note}` : ""}`,
            "success",
          );
          if (pageType === "hydrus") {
            await client.addFiles({
              hashes: [response.hash],
              page_key: pageKey,
            });
            await updatePageContents(pageKey, pageType);
          } else {
            const identifiers = await client.getFileIdsByHashes([
              response.hash,
            ]);
            if (identifiers.metadata[0] && identifiers.metadata[0].file_id) {
              await addFilesToPage(pageKey, pageType, [
                identifiers.metadata[0].file_id,
              ]);
            } else {
              console.warn(
                `Hydrus API did not return file id for hash ${response.hash}`,
              );
            }
          }
        } finally {
          removeToast(toastId);
        }
      }
    };

    const handleDragOver = (event: DragEvent) => {
      event.preventDefault();
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = "copy";
        event.dataTransfer.effectAllowed = "copy";
      }
    };

    const handleDragEnter = (event: DragEvent) => {
      event.preventDefault();
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = "copy";
        event.dataTransfer.effectAllowed = "copy";
      }
    };

    window.addEventListener("drop", handleDrop);
    window.addEventListener("dragover", handleDragOver);
    window.addEventListener("dragenter", handleDragEnter);
    return () => {
      window.removeEventListener("drop", handleDrop);
      window.removeEventListener("dragover", handleDragOver);
      window.removeEventListener("dragenter", handleDragEnter);
    };
  }, [
    pageKey,
    setSelectedFiles,
    addToast,
    removeToast,
    updateToastProgress,
    pageType,
    updatePageContents,
    addFilesToPage,
  ]);

  // Handle click outside of file items
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (gridRef.current && event.target instanceof Element) {
        // Check if the click was on the grid but not on a file item
        if (
          gridRef.current.contains(event.target) &&
          !event.target.closest("[data-file-item]") &&
          !event.shiftKey &&
          !event.ctrlKey
        ) {
          // Ignore clicks on the scrollbar
          const gridRect = gridRef.current.getBoundingClientRect();
          if (
            event.pageX - gridRect.left + gridRef.current.scrollLeft >
            gridRef.current.clientWidth
          ) {
            return;
          }
          clearSelectedFiles(pageKey);
          setActiveFileId(pageKey, null);
        }
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [pageKey, clearSelectedFiles, setActiveFileId]);

  const handleFileClick = (fileId: number, event: React.MouseEvent) => {
    if (event.detail > 1) {
      return;
    }

    const selectedFiles = selectedFilesByPage[pageKey] || [];
    const activeFileId = activeFileByPage[pageKey];

    if (event.ctrlKey || event.metaKey) {
      // Toggle selection with Ctrl/Cmd
      toggleFileSelection(fileId);
    } else if (event.shiftKey && selectedFiles.length > 0 && activeFileId) {
      // Select range with Shift
      const currentIndex = fileIdToIndex.get(fileId);
      const activeIndex = fileIdToIndex.get(activeFileId);

      if (currentIndex !== undefined && activeIndex !== undefined) {
        const start = Math.min(currentIndex, activeIndex);
        const end = Math.max(currentIndex, activeIndex);
        const rangeIds = fileIds.slice(start, end + 1);

        setSelectedFiles(pageKey, rangeIds);
      }
    } else {
      // Regular click - select only this file
      setSelectedFiles(pageKey, [fileId]);
      setActiveFileId(pageKey, fileId);
    }
  };

  const handleFileDoubleClick = (fileId: number) => {
    // Double click - open modal
    const fileIndex = fileIdToIndex.get(fileId);
    if (fileIndex !== undefined) {
      pendingViewerSelectionRef.current = null;
      setModalIndex(fileIndex);
    }
    return;
  };

  const handleViewContextMenu = (event: React.MouseEvent) => {
    event.preventDefault();
    showContextMenu(event, viewMenuWithUtilityItems);
  };

  const toggleFileSelection = (fileId: number) => {
    if (isFileSelected(fileId)) {
      setSelectedFiles(
        pageKey,
        selectedFiles.filter((id) => id !== fileId),
        { offerRestore: false },
      );
      if (activeFileId === fileId) {
        setActiveFileId(pageKey, null);
      }
    } else {
      addSelectedFiles(pageKey, [fileId]);
      if (!activeFileId) {
        setActiveFileId(pageKey, fileId);
      }
    }
  };

  const handleFileContextMenu = (event: React.MouseEvent, fileId: number) => {
    event.preventDefault();
    event.stopPropagation();

    let selectedFiles = selectedFilesByPage[pageKey] || [];
    const fileWasSelected = isFileSelected(fileId);

    // If the file isn't in the current selection, select only it
    if (!fileWasSelected) {
      setSelectedFiles(pageKey, [fileId]);
      selectedFiles = [fileId];
    }
    // Always make this file active
    setActiveFileId(pageKey, fileId);

    // Get the selected files' metadata
    const selectedFileMetadata = loadedFiles.filter((f) =>
      fileWasSelected ? isFileSelected(f.file_id) : f.file_id === fileId,
    );

    // Show context menu
    showContextMenu(
      event,
      getFileMenuItems(fileId, selectedFiles, selectedFileMetadata),
    );
  };

  const getFileMenuItems = (
    fileId: number,
    selectedFiles: number[],
    selectedFileMetadata: FileMetadata[],
  ): MenuItem[] => {
    return [
      {
        id: "open-new-tab",
        label: "Open in New Tab",
        icon: <ExternalLinkIcon />,
        onClick: () => {
          window.open(client.getFileUrl(fileId), "_blank");
        },
      },
      {
        id: "open-new-page",
        label: "Open in New Page",
        icon: <PlusIcon />,
        onClick: () => {
          const newPageKey = Math.random().toString(36).substring(2);
          addVirtualPage(newPageKey, {
            name: "files (" + selectedFiles.length + ")",
            fileIds: [...selectedFiles],
          });
          setPage(newPageKey, "virtual");
        },
      },
      {
        id: "find-similar",
        label: "Find Similar",
        icon: <SearchIcon />,
        items: [
          {
            id: "similar-0",
            label: "Exact match",
            onClick: () => findSimilarFiles(0),
          },
          {
            id: "similar-2",
            label: "Very similar",
            onClick: () => findSimilarFiles(2),
          },
          {
            id: "similar-4",
            label: "Similar",
            onClick: () => findSimilarFiles(4),
          },
          {
            id: "similar-8",
            label: "Speculative",
            onClick: () => findSimilarFiles(8),
          },
        ],
      },
      {
        id: "relationship-menu",
        label: "Relationships",
        icon: <LinkIcon />,
        items: [
          {
            id: "open-best",
            label: "Open best files in new page",
            icon: <LinkIcon />,
            onClick: async () => {
              const hashes = metadataLoadController
                ? (
                    await metadataLoadController.demandFetchMetadata(
                      selectedFiles,
                    )
                  ).map((f) => f.hash)
                : selectedFileMetadata.map((f) => f.hash);
              const relationships = await client.getFileRelationships({
                hashes,
              });
              const kingHashes = new Set(
                Object.values(relationships.file_relationships).map(
                  (file) => file.king,
                ),
              );
              const files = await client.getFileIdsByHashes([...kingHashes]);
              const fileIds = files.metadata.map((file) => file.file_id);
              const newPageKey = Math.random().toString(36).substring(2);
              addVirtualPage(newPageKey, {
                name: `best files (${fileIds.length})`,
                fileIds,
              });
              setPage(newPageKey, "virtual");
            },
          },
          {
            id: "set-relationship",
            label: "Set Relationship",
            icon: <LinkIcon />,
            disabled: selectedFiles.length < 2,
            items: [
              {
                id: "relationship-better",
                label: "This file is better than all selected files",
                onClick: () => {
                  markActiveFileAsBetter();
                },
              },
            ],
          },
        ],
      },
      {
        id: "remove-files",
        label: "Remove files",
        icon: <CircleMinusIcon />,
        disabled: pageType === "hydrus",
        onClick: () => {
          removeFilesFromPage(pageKey, pageType, selectedFiles);
        },
      },
      {
        id: "divider1",
        divider: true,
        label: "",
      },
      {
        id: "share",
        label: "Share",
        icon: <Share2Icon />,
        items: [
          {
            id: "copy-image",
            label: `Copy Image`,
            icon: <UploadIcon />,
            onClick: async () => {
              const toast = addToast(
                "Copying image to clipboard (Fetching and rendering...)",
                "info",
                {
                  duration: false,
                },
              );
              let blob: Blob;
              try {
                const currentIndex = fileIdToIndex.get(fileId);
                if (currentIndex === undefined) return;
                const fileData = metadataLoadController
                  ? (
                      await metadataLoadController.demandFetchMetadata([fileId])
                    )[0]
                  : loadedFiles[currentIndex];
                if (!fileData) return;
                const renderer = renderDispatch(fileData);
                const bitmap = await renderer.rasterize(
                  new URL(client.getFileUrl(fileId), document.URL),
                  { ...fileData },
                );
                const canvas = document.createElement("canvas");
                canvas.width = bitmap.width;
                canvas.height = bitmap.height;
                const ctx = canvas.getContext("2d");
                if (!ctx) {
                  throw new Error("Failed to get 2D rendering context");
                }
                ctx.drawImage(bitmap, 0, 0, bitmap.width, bitmap.height);
                blob = await new Promise<Blob>((resolve, reject) => {
                  canvas.toBlob((blob) => {
                    if (blob) {
                      resolve(blob);
                    } else {
                      reject(new Error("Rendering canvas to blob failed"));
                    }
                  });
                });
              } catch (e) {
                addToast(`Error copying image to clipboard: ${e}`, "error");
                return;
              } finally {
                removeToast(toast);
              }
              const copyToClipboard = async () => {
                try {
                  await navigator.clipboard.write([
                    new ClipboardItem({ [blob.type]: blob }),
                  ]);
                  addToast("Image copied to clipboard.", "success");
                } catch (e) {
                  const toast = addToast(
                    `Error copying image to clipboard: ${e}. Try again?`,
                    "error",
                    {
                      duration: false,
                      actions: [
                        {
                          label: "Retry",
                          variant: "primary",
                          callback: async () => {
                            removeToast(toast);
                            await copyToClipboard();
                          },
                        },
                      ],
                    },
                  );
                }
              };
              await copyToClipboard();
            },
          },
          {
            id: "copy-hashes",
            label: `Copy Hash${selectedFileMetadata.length > 1 ? "es" : ""}`,
            icon: <LinkIcon />,
            onClick: () => {
              navigator.clipboard.writeText(
                selectedFileMetadata.map((f) => f.hash).join("\n"),
              );
            },
          },
          {
            id: "copy-file-ids",
            label: `Copy ID${selectedFileMetadata.length > 1 ? "s" : ` (${fileId})`}`,
            icon: <LinkIcon />,
            onClick: () => {
              navigator.clipboard.writeText(
                selectedFileMetadata.map((f) => f.file_id).join("\n"),
              );
            },
          },
          {
            id: "copy-urls",
            label: `Copy URL${selectedFileMetadata.length > 1 ? "s" : ""}`,
            icon: <LinkIcon />,
            onClick: () => {
              navigator.clipboard.writeText(
                selectedFileMetadata
                  .map((f) => client.getFileUrl(f.file_id))
                  .join("\n"),
              );
            },
          },
          {
            id: "download",
            label: `Download${selectedFiles.length > 1 ? " all as ZIP" : ""}`,
            icon: <DownloadIcon />,
            onClick: async () => {
              const files = metadataLoadController
                ? await metadataLoadController.demandFetchMetadata(
                    selectedFiles,
                  )
                : selectedFileMetadata;
              if (files.length > 1) {
                let abortController: AbortController | null = null;
                if (typeof AbortController !== "undefined") {
                  abortController = new AbortController();
                }
                const fileCount = selectedFiles.length;
                const toastId = addToast(
                  `Downloading ${fileCount} files...`,
                  "info",
                  {
                    duration: false,
                    actions: [
                      {
                        variant: "danger",
                        label: "Cancel",
                        callback: () => {
                          abortController?.abort();
                          removeToast(toastId);
                        },
                      },
                    ],
                  },
                );
                try {
                  const { BlobWriter, ZipWriter } = await import(
                    "@/utils/zipjs"
                  );
                  const zipBlobWriter = new BlobWriter("application/zip");
                  const zipWriter = new ZipWriter(zipBlobWriter);
                  let filesDone = 0;
                  await Promise.all(
                    files.map(async (meta) => {
                      const url = client.getFileUrl(meta.file_id);
                      const response = await fetch(
                        url,
                        abortController
                          ? { signal: abortController.signal }
                          : {},
                      );
                      if (!response.ok) {
                        throw new Error(
                          `Failed to download file ${meta.file_id}: ${response.status} ${response.statusText}`,
                        );
                      }
                      const blob = await response.blob();
                      const filetype =
                        meta.filetype_enum ??
                        HydrusFileType.APPLICATION_OCTET_STREAM;
                      const ext = filetypeEnumToExt.get(filetype) || "bin";
                      await zipWriter.add(`${meta.hash}.${ext}`, blob.stream());
                      updateToastProgress(
                        toastId,
                        (100 * ++filesDone) / fileCount,
                      );
                    }),
                  );
                  abortController?.signal.throwIfAborted?.();
                  await zipWriter.close();
                  const zipBlob = await zipBlobWriter.getData();
                  abortController?.signal.throwIfAborted?.();
                  let url: string | undefined = undefined;
                  try {
                    url = URL.createObjectURL(zipBlob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = "files.zip";
                    a.click();
                  } finally {
                    setTimeout(() => {
                      if (url) URL.revokeObjectURL(url);
                    }, 10);
                  }
                  addToast("Download as ZIP operation finished.", "success");
                } catch (e: unknown) {
                  addToast(`Download as ZIP operation failed: ${e}`, "error");
                } finally {
                  removeToast(toastId);
                }
              } else if (files.length === 1 && files[0]) {
                const meta = files[0];
                const a = document.createElement("a");
                a.href = client.getFileUrl(meta.file_id, true);
                a.click();
              }
            },
          },
        ],
      },
      {
        id: "divider2",
        divider: true,
        label: "",
      },
      {
        id: "edit-tags",
        label: "Edit Tags",
        icon: <TagIcon />,
        onClick: async () => {
          setTagEditFiles(
            metadataLoadController
              ? await metadataLoadController.demandFetchMetadata(selectedFiles)
              : selectedFileMetadata,
          );
          setShowEditTagsModal(true);
        },
      },
      {
        id: "edit-urls",
        label: "Edit URLs",
        icon: <LinkIcon />,
        onClick: async () => {
          setUrlEditFiles(
            metadataLoadController
              ? await metadataLoadController.demandFetchMetadata(selectedFiles)
              : selectedFileMetadata,
          );
          setShowEditUrlsModal(true);
        },
      },
      {
        id: "edit-notes",
        label: "Edit Notes",
        icon: <SquarePenIcon />,
        onClick: async () => {
          const currentIndex = fileIdToIndex.get(fileId);
          if (currentIndex === undefined) return;
          const file = metadataLoadController
            ? (await metadataLoadController.demandFetchMetadata([fileId]))[0]
            : loadedFiles[currentIndex];
          if (!file) {
            return;
          }
          setEditNotesFile(file);
          setShowEditNotesModal(true);
        },
      },
      {
        id: "manage",
        label: "Manage",
        icon: <FileIcon />,
        items: [
          {
            id: "archive",
            label: "Archive",
            icon: <ArchiveIcon />,
            onClick: () => archiveFilesById(selectedFiles),
          },
          {
            id: "unarchive",
            label: "Re-inbox",
            icon: <ArchiveRestoreIcon />,
            onClick: () => unarchiveFilesById(selectedFiles),
          },
          {
            id: "delete",
            label: "Delete",
            icon: <Trash2Icon />,
            onClick: () => deleteFilesById(selectedFiles),
          },
          {
            id: "undelete",
            label: "Undelete",
            icon: <Undo2Icon />,
            onClick: () => undeleteFilesById(selectedFiles),
          },
        ],
      },
      {
        id: "divider3",
        divider: true,
        label: "",
      },
      {
        id: "utilities",
        label: "Utilities",
        icon: <WrenchIcon />,
        items: [
          {
            id: "sauce-nao",
            label: "Sauce Nao Lookup",
            onClick: async () => {
              const toast = addToast("Preparing Sauce Nao request...", "info", {
                duration: false,
              });
              try {
                const thumbnail = await (
                  await fetch(client.getThumbnailUrl(fileId))
                ).blob();
                const dataTransfer = new DataTransfer();
                const file = new File([thumbnail], "image.jpg");
                dataTransfer.items.add(file);
                const form = document.createElement("form");
                const fileInput = document.createElement("input");
                const urlInput = document.createElement("input");
                const submitInput = document.createElement("input");
                form.target = "_blank";
                form.enctype = "multipart/form-data";
                form.method = "post";
                form.action = "https://saucenao.com/search.php";
                form.style.display = "none";
                fileInput.type = "file";
                fileInput.name = "file";
                fileInput.files = dataTransfer.files;
                urlInput.type = "text";
                urlInput.name = "url";
                urlInput.value = "Paste Image URL";
                submitInput.type = "submit";
                submitInput.value = "SEARCH";
                form.appendChild(fileInput);
                form.appendChild(urlInput);
                form.appendChild(submitInput);
                document.body.appendChild(form);
                submitInput.click();
                document.body.removeChild(form);
                addToast("Dispatched Sauce Nao request.", "success");
              } catch (e) {
                addToast(`Error creating Sauce Nao request: ${e}`, "error");
              } finally {
                removeToast(toast);
              }
            },
          },
          {
            id: "photopea",
            label: "Open in Photopea",
            onClick: async () => {
              // Paranoid as it may be, users should be aware of the risks.
              if (!isServerMode && !allowTokenPassing) {
                setShowTokenPassingModal(true);
                return;
              }
              const filesToOpen = await Promise.all(
                selectedFileMetadata.map(async (meta) => {
                  const url = await client.getBridgeUrl(meta.file_id);
                  return {
                    url,
                    meta,
                  };
                }),
              );
              window.open(
                `https://www.photopea.com#${encodeURIComponent(
                  JSON.stringify({
                    files: filesToOpen.map((file) => file.url),
                    script: `${filesToOpen
                      .map(
                        (file, i) =>
                          `if(app.activeDocument==app.documents[${i}])app.activeDocument.name="file_${file.meta.file_id}"`,
                      )
                      .join(";")}`,
                  }),
                )}`,
              );
            },
          },
          {
            id: "batch-autotag",
            label: "Batch Autotag...",
            onClick: () => {
              setBatchAutotagFiles(selectedFileMetadata);
              setShowBatchAutotagModal(true);
            },
          },
          {
            id: "divider7",
            divider: true,
            label: "",
          },
          ...viewUtilityMenuItems,
        ],
      },
      {
        id: "divider4",
        divider: true,
        label: "",
      },
      ...viewMenuItems,
    ];
  };

  // File that the actions on the whole selection start from
  const primaryFileId =
    activeFileId && isFileSelected(activeFileId)
      ? activeFileId
      : selectedFiles[0];

  const selectedSize = useMemo(
    () =>
      selectedFiles.reduce(
        (size, id) =>
          size + (loadedFiles[fileIdToIndex.get(id) ?? -1]?.size ?? 0),
        0,
      ),
    [fileIdToIndex, loadedFiles, selectedFiles],
  );

  const runSelectionAction = (id: string) => {
    if (primaryFileId === undefined) return;
    const items = getFileMenuItems(
      primaryFileId,
      selectedFiles,
      loadedFiles.filter((f) => isFileSelected(f.file_id)),
    );
    items
      .flatMap((item) => [item, ...(item.items ?? [])])
      .find((item) => item.id === id)
      ?.onClick?.();
  };

  const longPressHandlers = useLongPress((event) => {
    if (
      !useContextMenuStore.getState().isOpen &&
      event.target &&
      event.target instanceof Element
    ) {
      let target: Element | null = event.target;
      while (target) {
        if (target.hasAttribute("data-file-id")) {
          break;
        }
        target = target.parentElement;
      }
      if (!target) {
        return;
      }
      const fileId = target.getAttribute("data-file-id");
      if (!fileId) {
        return;
      }
      handleFileContextMenu(event, Number(fileId));
    }
  });

  // Modal navigation handlers
  const handleModalClose = () => {
    pendingViewerSelectionRef.current = fileIds[modalIndex] ?? null;
    setModalIndex(-1);
  };

  useEffect(() => {
    if (modalIndex !== -1) return;
    const lastViewedFileId = pendingViewerSelectionRef.current;
    pendingViewerSelectionRef.current = null;
    if (lastViewedFileId === null) return;

    const currentSelection =
      usePageStore.getState().selectedFilesByPage[pageKey] || [];
    const viewerExitSelection = getViewerExitSelection(
      currentSelection,
      lastViewedFileId,
    );
    if (!viewerExitSelection) return;

    setSelectedFiles(pageKey, viewerExitSelection);
    setActiveFileId(pageKey, lastViewedFileId);
  }, [modalIndex, pageKey, setActiveFileId, setSelectedFiles]);

  const modalHasPrevious = modalIndex > 0;
  const modalHasNext = modalIndex < fileIds.length - 1;

  const handleModalPrevious = () => {
    if (modalHasPrevious) {
      setModalIndex(modalIndex - 1);
    }
  };

  const handleModalNext = () => {
    if (modalHasNext) {
      setModalIndex(modalIndex + 1);
    }
  };

  // Handle keyboard navigation
  const handleFileKeyDown = (fileId: number, event: React.KeyboardEvent) => {
    const currentIndex = fileIdToIndex.get(fileId);
    if (currentIndex === undefined) return;

    let nextIndex: number | null = null;

    switch (event.key) {
      case "ArrowLeft":
      case "ArrowRight":
      case "ArrowUp":
      case "ArrowDown":
        event.preventDefault();
        nextIndex = getNeighbor(layout, currentIndex, event.key);
        break;

      case "Enter":
      case " ":
        event.preventDefault();
        if (event.ctrlKey || event.metaKey) {
          // Toggle selection with Ctrl/Cmd
          if (selectionIncludesIndex(selectionIndex, currentIndex)) {
            setSelectedFiles(
              pageKey,
              selectedFiles.filter((id) => id !== fileId),
              { offerRestore: false },
            );
            if (activeFileId === fileId) {
              setActiveFileId(pageKey, null);
            }
          } else {
            addSelectedFiles(pageKey, [fileId]);
            if (!activeFileId) {
              setActiveFileId(pageKey, fileId);
            }
          }
        } else if (event.shiftKey && selectedFiles.length > 0 && activeFileId) {
          // Select range with Shift
          const activeIndex = fileIdToIndex.get(activeFileId);
          if (activeIndex !== undefined) {
            const start = Math.min(currentIndex, activeIndex);
            const end = Math.max(currentIndex, activeIndex);
            const rangeIds = fileIds.slice(start, end + 1);
            setSelectedFiles(pageKey, rangeIds);
          }
        } else {
          // Regular activation
          setSelectedFiles(pageKey, [fileId]);
          setActiveFileId(pageKey, fileId);
          if (event.key === "Enter") {
            // Open modal on Enter
            setModalIndex(currentIndex);
          }
        }
        break;
    }

    if (nextIndex !== null && nextIndex >= 0 && nextIndex < fileIds.length) {
      const nextFileId = fileIds[nextIndex];
      if (nextFileId) {
        setFocusedFileId(nextFileId);
        document
          .querySelector<HTMLElement>(`[data-file-id="${nextFileId}"]`)
          ?.focus();
      }
    }
  };

  // Handle mouse down to start drag
  const handleMouseDown = (event: React.MouseEvent) => {
    // Only start drag on left click and if clicking the grid background
    if (event.button !== 0 || event.target !== gridRef.current) return;

    const grid = gridRef.current;
    if (!grid) return;
    // Ignore clicks on the scrollbar
    const gridRect = grid.getBoundingClientRect();
    if (event.pageX - gridRect.left + grid.scrollLeft > grid.clientWidth) {
      return;
    }

    event.preventDefault();
    setIsDragging(true);

    const { pageX, pageY } = event;
    const mouseX = pageX - gridRect.left + grid.scrollLeft;
    const mouseY = pageY - gridRect.top + grid.scrollTop;
    setDragStart({ x: mouseX, y: mouseY });
    setDragEnd({ x: mouseX, y: mouseY });

    // Store current selection to support Shift+drag
    dragStartSelectionRef.current =
      event.shiftKey || event.ctrlKey ? selectedFilesByPage[pageKey] || [] : [];

    inverseSelection.current = event.ctrlKey;

    // Clear selection if not holding Shift or Ctrl
    if (!event.shiftKey && !event.ctrlKey) {
      clearSelectedFiles(pageKey);
      setActiveFileId(pageKey, null);
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    }
  };

  // Handle mouse move during drag
  const handleMouseMove = useCallback(
    (event: MouseEvent) => {
      if (!isDragging || !dragStart || !gridRef.current) return;

      const { pageX, pageY } = event;
      const grid = gridRef.current;
      const gridRect = grid.getBoundingClientRect();
      const mouseX = pageX - gridRect.left + grid.scrollLeft;
      let mouseY = pageY - gridRect.top + grid.scrollTop;
      const scrollSpeed = 50;

      // Scroll up if mouse is near top edge and the scroll position is not already at the top
      if (event.pageY - gridRect.top < 50 && grid.scrollTop > 0) {
        grid.scrollTop = Math.max(0, grid.scrollTop - scrollSpeed);
        mouseY -= scrollSpeed;
      }

      // Scroll down if mouse is near bottom edge
      if (event.pageY - gridRect.top > grid.clientHeight - 50) {
        grid.scrollTop = Math.min(
          grid.scrollHeight - grid.clientHeight,
          grid.scrollTop + scrollSpeed,
        );
        mouseY += scrollSpeed;
      }

      setDragEnd({
        x: mouseX,
        y: mouseY,
      });

      const selectionRect = {
        left: Math.min(dragStart.x, mouseX),
        top: Math.min(dragStart.y, mouseY),
        width: Math.abs(mouseX - dragStart.x),
        height: Math.abs(mouseY - dragStart.y),
      };

      const selectedFiles = getIndicesInRect(layout, selectionRect).flatMap(
        (index) => fileIds[index] ?? [],
      );

      // Update selection
      let fileIdsToSelect = [];
      if (inverseSelection.current) {
        const selectedFileSet = new Set(selectedFiles);
        fileIdsToSelect = dragStartSelectionRef.current.filter(
          (id) => !selectedFileSet.has(id),
        );
      } else {
        fileIdsToSelect = [
          ...new Set([...dragStartSelectionRef.current, ...selectedFiles]),
        ];
      }

      if (
        fileIdsToSelect.length !== 0 ||
        (selectedFilesByPage[pageKey] &&
          selectedFilesByPage[pageKey].length !== 0)
      ) {
        setSelectedFiles(pageKey, fileIdsToSelect, { offerRestore: false });
      }

      // Update active file
      if (fileIdsToSelect.length > 0 && fileIdsToSelect[0]) {
        if (
          !activeFileByPage[pageKey] ||
          !fileIdsToSelect.includes(activeFileByPage[pageKey])
        ) {
          setActiveFileId(pageKey, fileIdsToSelect[0]);
        }
      } else if (fileIdsToSelect.length === 0 && activeFileByPage[pageKey]) {
        if (activeFileByPage[pageKey]) {
          setActiveFileId(pageKey, null);
        }
      }
    },
    [
      isDragging,
      dragStart,
      fileIds,
      pageKey,
      setSelectedFiles,
      setActiveFileId,
      activeFileByPage,
      selectedFilesByPage,
      layout,
    ],
  );

  // Handle mouse up to end drag
  const handleMouseUp = useCallback(() => {
    if (!isDragging) return;

    setIsDragging(false);
    setDragStart(null);
    setDragEnd(null);
    dragStartSelectionRef.current = [];
  }, [isDragging]);

  useEffect(() => {
    if (!isDragging) {
      return;
    }
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDragging, handleMouseMove, handleMouseUp]);

  const isLoading =
    isLoadingFiles || (pageType === "search" && searchStatus === "loading");

  const renderFiles = fileIds.slice(
    renderView.firstIndex,
    renderView.lastIndex,
  );

  return (
    <div className="flex h-full min-h-0 grow flex-col">
      <div className="relative flex flex-wrap items-center gap-2 px-panel pt-panel pb-1">
        {/* Render SearchBar only in search mode */}
        {pageType === "search" ? (
          <div className="min-w-0 flex-[1_1_20rem] max-sm:contents">
            <PageSearchBar />
          </div>
        ) : (
          <h2 className="min-w-0 flex-1 truncate px-1 text-sm font-semibold">
            {pageName}
          </h2>
        )}
        <LayoutSwitch />
      </div>
      {pageFileIds.length > 0 && (
        <QuickFilterBar
          total={pageFileIds.length}
          counts={filterCounts}
          value={filterId}
          onChange={changeFilter}
        />
      )}
      <div className="relative isolate min-h-0 flex-1 overflow-hidden">
        <ScrollView
          ref={gridRef}
          className="relative h-full overflow-auto select-none [-webkit-touch-callout:none] [overflow-anchor:none] [scrollbar-gutter:stable]"
          style={{ cursor: isDragging ? "crosshair" : undefined }}
          onMouseDown={handleMouseDown}
          onContextMenu={handleViewContextMenu}
          onScroll={(event) => {
            scrollTopRef.current = event.currentTarget.scrollTop;
            updateRenderView();
            updateSelectionOverflow();
          }}
          loaded={fileIds.length !== 0 && renderView.lastIndex !== 0}
        >
          {/* Selection rectangle */}
          {isDragging && dragStart && dragEnd && (
            <div
              className="pointer-events-none absolute z-10 border border-primary-edge bg-primary-edge/20"
              style={{
                left: Math.min(dragStart.x, dragEnd.x),
                top: Math.min(dragStart.y, dragEnd.y),
                width: Math.abs(dragEnd.x - dragStart.x),
                height: Math.abs(dragEnd.y - dragStart.y),
              }}
            />
          )}

          {isLoading && fileIds.length === 0 ? (
            // Loading state
            <div className="pointer-events-none flex items-center justify-center py-10 select-none">
              <div className="loading size-8 loading-spinner text-content-muted"></div>
            </div>
          ) : error ? (
            // Error state
            <div className="pointer-events-none flex flex-col items-center justify-center py-10 text-red-400 select-none">
              <div>{error}</div>
            </div>
          ) : fileIds.length === 0 && pageFileIds.length > 0 ? (
            // No file matches the filter
            <div className="flex flex-col items-center justify-center gap-3 py-10 text-content-muted">
              <div>
                {isLoadingFiles
                  ? "No file matches this filter yet"
                  : "No file matches this filter"}
              </div>
              <PushButton onClick={() => changeFilter(null)}>
                Show all files
              </PushButton>
            </div>
          ) : fileIds.length === 0 ? (
            // Empty state
            <div className="pointer-events-none flex flex-col items-center justify-center py-10 text-content-muted select-none">
              {pageType === "search" ? (
                !searchTags.length ? (
                  <>
                    <SearchIcon className="mb-2 size-12 text-content-faint" />
                    <div>Start your search</div>
                    <div className="mt-1 text-sm">
                      Add tags above to find files
                    </div>
                  </>
                ) : searchStatus === "initial" ? (
                  <>
                    <SearchIcon className="mb-2 size-12 text-content-faint" />
                    <div>
                      Edit the search query or press the search button to start
                    </div>
                    <div className="mt-1 text-sm">
                      Your search query is ready.
                    </div>
                  </>
                ) : searchError ? (
                  <>
                    <CircleAlertIcon className="mb-2 size-12 text-red-500" />
                    <div>Error loading search results</div>
                    <div className="mt-1 text-sm">Error: {searchError}</div>
                  </>
                ) : (
                  <>
                    <SearchIcon className="mb-2 size-12 text-content-faint" />
                    <div>No search results</div>
                    <div className="mt-1 text-sm">Try different tags</div>
                  </>
                )
              ) : (
                <>
                  <div>No files in this page</div>
                </>
              )}
            </div>
          ) : (
            <>
              {fileLayout === "table" && <FileRowHeader />}
              {renderFiles.map((fileId, i) => {
                const fileIndex = renderView.firstIndex + i;
                const isSelected = selectionIncludesIndex(
                  selectionIndex,
                  fileIndex,
                );
                return (
                  <FileTile
                    key={fileId}
                    fileId={fileId}
                    fileData={loadedFiles[fileIndex]}
                    mode={fileLayout}
                    bounds={layout.bounds(fileIndex)}
                    isSelected={isSelected}
                    onToggle={() => toggleFileSelection(fileId)}
                    onClick={(e) => handleFileClick(fileId, e)}
                    onDoubleClick={() => handleFileDoubleClick(fileId)}
                    onKeyDown={(e) => handleFileKeyDown(fileId, e)}
                    onMouseUp={(e) => {
                      if (e.button === 1) {
                        e.preventDefault();
                        window.open(client.getFileUrl(fileId), "_blank");
                      }
                    }}
                    onContextMenu={(e) => handleFileContextMenu(e, fileId)}
                    {...longPressHandlers}
                  />
                );
              })}
              {/* Gives the view the height of all the files */}
              <div
                className="pointer-events-none absolute top-0 w-px"
                style={{
                  height: `${layout.height + (selectedFiles.length > 0 ? SELECTION_ACTIONS_SPACE : 0)}px`,
                }}
              />
            </>
          )}
        </ScrollView>

        {selectionOverflow.above > 0 && (
          <button
            type="button"
            className={`absolute ${fileLayout === "table" ? "top-11" : "top-2"} left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-full border border-primary-text bg-primary-tint px-2.5 py-1 text-sm leading-none text-primary-soft opacity-80 hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-primary-text`}
            onClick={() => scrollToSelectionEdge("top")}
            title={`Show ${selectionOverflow.above} selected file${selectionOverflow.above === 1 ? "" : "s"} above`}
            aria-label={`Show selected files above (${selectionOverflow.above})`}
          >
            <ChevronUpIcon className="size-3.5" />
            <span>{selectionOverflow.above} selected</span>
          </button>
        )}

        {selectionOverflow.below > 0 && (
          <button
            type="button"
            className="absolute bottom-18 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-full border border-primary-text bg-primary-tint px-2.5 py-1 text-sm leading-none text-primary-soft opacity-80 hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-primary-text"
            onClick={() => scrollToSelectionEdge("bottom")}
            title={`Show ${selectionOverflow.below} selected file${selectionOverflow.below === 1 ? "" : "s"} below`}
            aria-label={`Show selected files below (${selectionOverflow.below})`}
          >
            <span>{selectionOverflow.below} selected</span>
            <ChevronDownIcon className="size-3.5" />
          </button>
        )}

        {primaryFileId !== undefined && (
          <SelectionActions
            count={selectedFiles.length}
            totalSize={selectedSize}
            archived={selectedFiles.every(
              (id) =>
                loadedFiles[fileIdToIndex.get(id) ?? -1]?.is_inbox === false,
            )}
            onOpen={() => handleFileDoubleClick(primaryFileId)}
            onAction={runSelectionAction}
            onMore={(event) => handleFileContextMenu(event, primaryFileId)}
            onClear={() => {
              clearSelectedFiles(pageKey);
              setActiveFileId(pageKey, null);
            }}
          />
        )}
      </div>

      {modalIndex !== -1 && fileIds[modalIndex] && (
        <FileViewerModal
          fileId={fileIds[modalIndex]}
          fileData={loadedFiles[modalIndex]}
          onClose={handleModalClose}
          onPrevious={handleModalPrevious}
          onNext={handleModalNext}
          hasPrevious={modalHasPrevious}
          hasNext={modalHasNext}
          fileIds={fileIds}
          index={modalIndex}
          onSelectIndex={setModalIndex}
        />
      )}

      {showEditTagsModal && (
        <EditTagsModal
          files={tagEditFiles}
          onClose={() => setShowEditTagsModal(false)}
        />
      )}

      {showImportUrlsModal && (
        <ImportUrlsModal
          pageKey={pageKey}
          pageType={pageType}
          onClose={() => setShowImportUrlsModal(false)}
        />
      )}

      {showEditUrlsModal && (
        <EditUrlsModal
          files={urlEditFiles}
          onClose={() => setShowEditUrlsModal(false)}
        />
      )}

      {showEditNotesModal && editNotesFile && (
        <EditNotesModal
          file={editNotesFile}
          onClose={() => setShowEditNotesModal(false)}
        />
      )}

      {showTokenPassingModal && (
        <TokenPassingModal
          onClose={() => setShowTokenPassingModal(false)}
        ></TokenPassingModal>
      )}

      {showBatchAutotagModal && (
        <BatchAutoTagModal
          files={batchAutotagFiles}
          onClose={() => setShowBatchAutotagModal(false)}
        ></BatchAutoTagModal>
      )}

      {showConfirmDeleteModal && (
        <ConfirmModal
          title="Delete files"
          message={`Are you sure you want to send ${deleteFileIds.length} file(s) to trash?`}
          confirmLabel="Delete"
          cancelLabel="Cancel"
          onCancel={() => setShowConfirmDeleteModal(false)}
          onConfirm={() => performDelete()}
        />
      )}

      {showExpressionFilterModal && (
        <ExpressionFilterModal
          onClose={() => setShowExpressionFilterModal(false)}
        />
      )}

      {showExpressionSortModal && (
        <ExpressionSortModal
          onClose={() => setShowExpressionSortModal(false)}
        />
      )}
    </div>
  );
};

function PageView(props: PageViewProps) {
  const [errorInfo, setErrorInfo] = useState<React.ErrorInfo>();
  return (
    <ErrorBoundary
      fallbackRender={(props) => (
        <Crash componentName="PageView" errorInfo={errorInfo} {...props} />
      )}
      onError={(_, errorInfo) => setErrorInfo(errorInfo)}
    >
      <PageViewImpl {...props} />
    </ErrorBoundary>
  );
}

export default PageView;
