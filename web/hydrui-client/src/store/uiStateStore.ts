import { create } from "zustand";
import { persist } from "zustand/middleware";

interface UIState {
  // Tag edit modal state
  lastActiveTagService: string | null;

  // Tab scroll positions
  scrollPositions: Record<string, number>;

  // Autotag model
  autotagModel: string;

  // Autotag threshold
  autotagThreshold: number;

  // Sidebar positioning
  sidebarWidthPercent: number;
  sidebarHidden: boolean;
  tagListHeightPercent: number;
  tagListHidden: boolean;
  previewHidden: boolean;

  // Height of the side panel on a phone
  phonePanelHeightPercent: number;

  // File viewer panels (tags and details)
  viewerPanelsHidden: boolean;

  // Filter expressions
  filterExpressionHistory: string[];
  savedFilterExpressions: Record<string, string>;

  // Sort expressions
  sortExpressionHistory: string[];
  savedSortExpressions: Record<string, string>;

  actions: {
    setLastActiveTagService: (serviceKey: string | null) => void;
    setScrollPosition: (pageKey: string, position: number) => void;
    getScrollPosition: (pageKey: string) => number;
    setAutotagModel: (model: string) => void;
    setAutotagThreshold: (threshold: number) => void;
    setSidebarWidthPercent: (value: number) => void;
    setSidebarHidden: (value: boolean) => void;
    setTagListHeightPercent: (value: number) => void;
    setTagListHidden: (value: boolean) => void;
    setPreviewHidden: (value: boolean) => void;
    setPhonePanelHeightPercent: (value: number) => void;
    setViewerPanelsHidden: (value: boolean) => void;
    recordFilterExpression: (expression: string) => void;
    clearFilterExpressionHistory: () => void;
    saveFilterExpression: (name: string, expression: string) => void;
    deleteFilterExpression: (name: string) => void;
    recordSortExpression: (expression: string) => void;
    clearSortExpressionHistory: () => void;
    saveSortExpression: (name: string, expression: string) => void;
    deleteSortExpression: (name: string) => void;
  };
}

export const useUIStateActions = () =>
  useUIStateStore((state) => state.actions);

export const useUIStateStore = create<UIState>()(
  persist(
    (set, get) => ({
      // Initial state
      lastActiveTagService: null,
      scrollPositions: {},
      scrollLocks: {},
      autotagModel: "",
      autotagThreshold: 0.85,
      sidebarWidthPercent: 20,
      sidebarHidden: false,
      tagListHeightPercent: 50,
      tagListHidden: false,
      previewHidden: false,
      phonePanelHeightPercent: 50,
      viewerPanelsHidden: false,
      filterExpressionHistory: [],
      savedFilterExpressions: {},
      sortExpressionHistory: [],
      savedSortExpressions: {},

      // Actions
      actions: {
        setLastActiveTagService: (serviceKey) =>
          set({ lastActiveTagService: serviceKey }),

        setScrollPosition: (pageKey, position) =>
          set((state) => ({
            scrollPositions: {
              ...state.scrollPositions,
              [pageKey]: position,
            },
          })),

        getScrollPosition: (pageKey) => get().scrollPositions[pageKey] || 0,

        setAutotagModel(model: string) {
          set({ autotagModel: model });
        },

        setAutotagThreshold(threshold: number) {
          set({ autotagThreshold: threshold });
        },

        setSidebarWidthPercent(value: number) {
          set({ sidebarWidthPercent: value });
        },

        setSidebarHidden(value: boolean) {
          set({ sidebarHidden: value });
        },

        setTagListHeightPercent(value: number) {
          set({ tagListHeightPercent: value });
        },

        setTagListHidden(value: boolean) {
          set({ tagListHidden: value });
        },

        setPreviewHidden(value: boolean) {
          set({ previewHidden: value });
        },

        setPhonePanelHeightPercent(value: number) {
          set({ phonePanelHeightPercent: value });
        },

        setViewerPanelsHidden(value: boolean) {
          set({ viewerPanelsHidden: value });
        },

        recordFilterExpression(expression: string) {
          set((state) => {
            if (state.filterExpressionHistory[0] === expression) {
              return {};
            }
            return {
              filterExpressionHistory: [
                expression,
                ...state.filterExpressionHistory,
              ].slice(0, 100),
            };
          });
        },

        clearFilterExpressionHistory() {
          set({ filterExpressionHistory: [] });
        },

        saveFilterExpression(name: string, expression: string) {
          set((state) => ({
            savedFilterExpressions: {
              ...state.savedFilterExpressions,
              [name]: expression,
            },
          }));
        },

        deleteFilterExpression(name: string) {
          set((state) => ({
            savedFilterExpressions: Object.fromEntries(
              Object.entries(state.savedFilterExpressions).filter(
                ([key]) => key !== name,
              ),
            ),
          }));
        },

        recordSortExpression(expression: string) {
          set((state) => {
            if (state.sortExpressionHistory[0] === expression) {
              return {};
            }
            return {
              sortExpressionHistory: [
                expression,
                ...state.sortExpressionHistory,
              ].slice(0, 100),
            };
          });
        },

        clearSortExpressionHistory() {
          set({ sortExpressionHistory: [] });
        },

        saveSortExpression(name: string, expression: string) {
          set((state) => ({
            savedSortExpressions: {
              ...state.savedSortExpressions,
              [name]: expression,
            },
          }));
        },

        deleteSortExpression(name: string) {
          set((state) => ({
            savedSortExpressions: Object.fromEntries(
              Object.entries(state.savedSortExpressions).filter(
                ([key]) => key !== name,
              ),
            ),
          }));
        },
      },
    }),
    {
      name: "hydrui-ui-state",
      // Only persist specific keys
      partialize: (state) => ({
        lastActiveTagService: state.lastActiveTagService,
        scrollPositions: state.scrollPositions,
        autotagModel: state.autotagModel,
        autotagThreshold: state.autotagThreshold,
        sidebarWidthPercent: state.sidebarWidthPercent,
        sidebarHidden: state.sidebarHidden,
        tagListHeightPercent: state.tagListHeightPercent,
        tagListHidden: state.tagListHidden,
        previewHidden: state.previewHidden,
        viewerPanelsHidden: state.viewerPanelsHidden,
        filterExpressionHistory: state.filterExpressionHistory,
        savedFilterExpressions: state.savedFilterExpressions,
        sortExpressionHistory: state.sortExpressionHistory,
        savedSortExpressions: state.savedSortExpressions,
      }),
    },
  ),
);
