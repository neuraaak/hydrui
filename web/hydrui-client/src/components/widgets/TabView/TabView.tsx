import { XIcon } from "lucide-react";
import React, { useEffect, useState } from "react";

import PageView from "@/components/widgets/PageView/PageView";
import {
  Tab,
  resolveActiveTabIndex,
  tabContainsKey,
  useTabs,
} from "@/hooks/useTabs";
import { usePageActions, usePageStore } from "@/store/pageStore";

interface TabRowProps {
  // Nested pages are pills inside of the panel of their parent.
  nested?: boolean;
  tabs: Tab[];
}

const TAB_DOT_COLORS: Record<Tab["type"], string> = {
  virtual: "bg-tab-virtual",
  search: "bg-tab-search",
  hydrus: "bg-tab-hydrus",
};

// Number of files of the open page. The other pages are not loaded, so their
// number is not known.
function FileCount() {
  const count = usePageStore((state) => state.fileIds.length);
  if (count === 0) return null;
  return (
    <span className="text-xs text-content-muted tabular-nums">
      {count.toLocaleString()}
    </span>
  );
}

const getTabColors = (active: boolean, selected: boolean, nested: boolean) => {
  if (active) {
    return `text-base-content ${nested ? "bg-tab-nested border-transparent" : "border-line bg-base-100"}`;
  }
  return `border-transparent hover:bg-hover ${selected ? "bg-base-300" : "text-content-soft"}`;
};

// TabRow handles a single row of tabs.
const TabRow: React.FC<TabRowProps> = ({ tabs, nested = false }) => {
  const {
    activePageKey,
    selectedPageKeys,
    actions: { setPage, removeVirtualPage, setSelectedPageKeys },
  } = usePageStore();

  const [currentIndex, setCurrentIndex] = useState<number>(() =>
    resolveActiveTabIndex(tabs, activePageKey, -1),
  );

  useEffect(() => {
    const nextIndex = resolveActiveTabIndex(tabs, activePageKey, currentIndex);
    if (nextIndex !== currentIndex) {
      setCurrentIndex(nextIndex);
    }
  }, [tabs, currentIndex, activePageKey]);

  const setTab = async (index: number) => {
    if (!tabs[index]) {
      return;
    }
    // Don't bother doing anything if we're already in a sub tab of this one.
    if (
      activePageKey &&
      tabs[index].key != activePageKey &&
      tabContainsKey(tabs[index], activePageKey)
    ) {
      return;
    }
    setPage(tabs[index].key, tabs[index].type);
    setCurrentIndex(index);
  };

  const handleTabClick = async (index: number, event: React.MouseEvent) => {
    const tab = tabs[index];
    if (!tab) {
      return;
    }
    if (event.ctrlKey || event.metaKey) {
      // Toggle selection with Ctrl/Cmd
      if (selectedPageKeys.includes(tab.key)) {
        setSelectedPageKeys(selectedPageKeys.filter((key) => key !== tab.key));
      } else {
        setSelectedPageKeys([...selectedPageKeys, tab.key]);
      }
    } else if (event.shiftKey && selectedPageKeys.length > 0) {
      // Shift-click to select a range
      const lastSelectedIndex = tabs.findIndex(
        (t) => t.key === selectedPageKeys[selectedPageKeys.length - 1],
      );

      if (lastSelectedIndex !== -1) {
        const currentIndex = tabs.findIndex((t) => t.key === tab.key);
        const start = Math.min(currentIndex, lastSelectedIndex);
        const end = Math.max(currentIndex, lastSelectedIndex);

        const keysInRange = tabs.slice(start, end + 1).map((t) => t.key);
        setSelectedPageKeys([
          ...new Set([...selectedPageKeys, ...keysInRange]),
        ]);
      }
    } else {
      // Regular click sets the active page
      await setTab(index);
    }
  };

  const handleCloseTab = async (
    index: number,
    event?: React.MouseEvent | React.KeyboardEvent,
  ) => {
    const tab = tabs[index];
    if (!tab) {
      return;
    }
    if (event) {
      event.stopPropagation();
    }

    const currentIndex = tabs.findIndex((t) => t.key === tab.key);

    // Don't allow closing non-closeable tabs
    if (!tab.closeable) {
      return;
    }

    // Remove from selected keys
    setSelectedPageKeys(selectedPageKeys.filter((key) => key !== tab.key));

    // TODO: logic specific to different page types should be consolidated elsewhere
    if (tab.type === "virtual") {
      removeVirtualPage(tab.key);
    }

    // If we closed the active tab, switch to another tab
    if (activePageKey === tab.key) {
      const remainingTabs = tabs.filter((t) => t.key !== tab.key);

      if (remainingTabs.length > 0) {
        // Try to switch to the tab to the left.
        await setTab(Math.max(0, currentIndex - 1));
      }
    }
  };

  const handleTabKeyDown = async (
    index: number,
    event: React.KeyboardEvent,
  ) => {
    const tab = tabs[index];
    if (!tab) {
      return;
    }

    switch (event.key) {
      case "ArrowLeft":
        event.preventDefault();
        if (index > 0) {
          const prevTab = tabs[index - 1];
          if (prevTab?.key)
            document
              .querySelector<HTMLElement>(`[data-tab-key="${prevTab.key}"]`)
              ?.focus();
        }
        break;

      case "ArrowRight":
        event.preventDefault();
        if (index < tabs.length - 1) {
          const nextTab = tabs[index + 1];
          if (nextTab?.key)
            document
              .querySelector<HTMLElement>(`[data-tab-key="${nextTab.key}"]`)
              ?.focus();
        }
        break;

      case "Enter":
      case " ":
        event.preventDefault();
        if (event.ctrlKey || event.metaKey) {
          // Toggle selection with Ctrl/Cmd
          if (selectedPageKeys.includes(tab.key)) {
            setSelectedPageKeys(
              selectedPageKeys.filter((key) => key !== tab.key),
            );
          } else {
            setSelectedPageKeys([...selectedPageKeys, tab.key]);
          }
        } else if (event.shiftKey && selectedPageKeys.length > 0) {
          // Shift selection - select range from last selected to current
          const lastSelectedIndex = tabs.findIndex(
            (t) => t.key === selectedPageKeys[selectedPageKeys.length - 1],
          );

          if (lastSelectedIndex !== -1) {
            const start = Math.min(index, lastSelectedIndex);
            const end = Math.max(index, lastSelectedIndex);

            const keysInRange = tabs.slice(start, end + 1).map((t) => t.key);
            setSelectedPageKeys([
              ...new Set([...selectedPageKeys, ...keysInRange]),
            ]);
          }
        } else {
          // Regular activation - select only this tab and make it active
          setSelectedPageKeys([tab.key]);
          await setTab(index);
        }
        break;

      case "Delete":
        event.preventDefault();
        if (tab.closeable) {
          await handleCloseTab(index, event);
        }
        break;
    }
  };

  return (
    <div className="flex h-full flex-col">
      {/* Tab bar */}
      <div
        className={`flex shrink-0 [scrollbar-width:none] gap-1 overflow-x-auto [&::-webkit-scrollbar]:hidden ${nested ? "px-panel pt-panel" : "pb-1.5 max-sm:pb-2.5"}`}
        role="tablist"
        aria-label="Page tabs"
      >
        {tabs.map((tab, index) => (
          <div
            key={tab.key}
            data-tab-key={tab.key}
            className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-field border ${nested ? "h-[calc(var(--row-height)+2px)]" : "h-[calc(var(--control-height)+2px)]"} px-3 text-sm whitespace-nowrap focus:outline-hidden focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-edge ${getTabColors(currentIndex === index, selectedPageKeys.includes(tab.key), nested)}`}
            role="tab"
            tabIndex={0}
            aria-selected={activePageKey === tab.key}
            aria-controls={`panel-${tab.key}`}
            onClick={(e) => handleTabClick(index, e)}
            onKeyDown={(e) => handleTabKeyDown(index, e)}
          >
            <span
              className={`size-1.75 shrink-0 rounded-full ${TAB_DOT_COLORS[tab.type]}`}
            />
            <span>{tab.name}</span>
            {activePageKey === tab.key && <FileCount />}
            {tab.closeable && (
              <button
                className="text-content-muted hover:text-base-content focus:text-base-content focus:outline-hidden disabled:cursor-not-allowed max-sm:-mr-3 max-sm:flex max-sm:size-10 max-sm:items-center max-sm:justify-center max-sm:disabled:hidden"
                onClick={(e) => handleCloseTab(index, e)}
                aria-label={`Close ${tab.name} tab`}
                tabIndex={-1} // Exclude from tab sequence, accessible via delete key
                disabled={tab.type === "hydrus"}
                title={
                  tab.type === "hydrus"
                    ? "Hydrus tabs cannot currently be closed from Tucana."
                    : undefined
                }
              >
                <XIcon className="size-4" />
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Content area */}
      <div
        className={`flex min-h-0 flex-1 flex-col overflow-y-hidden bg-base-100 ${nested ? "" : "rounded-box border border-line"}`}
        role="tabpanel"
        id={`panel-${currentIndex}`}
        aria-labelledby={activePageKey || undefined}
      >
        {currentIndex === -1 || !tabs[currentIndex] ? (
          <div className="flex h-full items-center justify-center text-content-muted">
            No page selected
          </div>
        ) : tabs[currentIndex].tabs.length > 0 ? (
          <TabRow tabs={tabs[currentIndex].tabs} nested />
        ) : (
          <PageView pageKey={tabs[currentIndex].key} />
        )}
      </div>
    </div>
  );
};

// TabView component to display and manage tabs
const TabView: React.FC = () => {
  const { initializeStartup } = usePageActions();

  const tabs = useTabs();

  // Resolve and load the configured startup state.
  useEffect(() => {
    initializeStartup();
  }, [initializeStartup]);

  return <TabRow tabs={tabs}></TabRow>;
};

export default TabView;
