import {
  ChartPieIcon,
  InfoIcon,
  LibraryIcon,
  ListChecksIcon,
  LogOutIcon,
  PanelLeftIcon,
  SearchIcon,
  SettingsIcon,
  TagIcon,
} from "lucide-react";
import {
  Fragment,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import logoUrl from "@/assets/logo.svg";
import AboutModal from "@/components/modals/AboutModal/AboutModal";
import DemoModal from "@/components/modals/DemoModal/DemoModal";
import SettingsModal from "@/components/modals/SettingsModal/SettingsModal";
import TranscriptionTranscriptModal from "@/components/modals/TranscriptionTranscriptModal/TranscriptionTranscriptModal";
import ReviewScreen from "@/components/screens/ReviewScreen/ReviewScreen";
import PopupPanel from "@/components/panels/PopupPanel/PopupPanel";
import CommandPalette from "@/components/widgets/CommandPalette/CommandPalette";
import { useCommands } from "@/components/widgets/CommandPalette/useCommands";
import ContextMenu from "@/components/widgets/Menu/ContextMenu";
import MenuBar from "@/components/widgets/Menu/MenuBar";
import Overview from "@/components/widgets/Overview/Overview";
import PhonePanel from "@/components/widgets/Sidebar/PhonePanel";
import Sidebar from "@/components/widgets/Sidebar/Sidebar";
import StatusBar from "@/components/widgets/StatusBar/StatusBar";
import TabView from "@/components/widgets/TabView/TabView";
import ToastContainer from "@/components/widgets/Toast/ToastContainer";
import {
  PHONE_QUERY,
  matchesMedia,
  useMediaQuery,
} from "@/hooks/useMediaQuery";
import { useApiActions } from "@/store/apiStore";
import { MenuBarMenu } from "@/store/contextMenuStore";
import { useInboxActions, useInboxStore } from "@/store/inboxStore";
import { usePageActions, usePageStore } from "@/store/pageStore";
import { SEARCH_PAGE_KEY } from "@/store/pageUtils";
import { useSearchActions, useSearchStore } from "@/store/searchStore";
import { useUIStateActions, useUIStateStore } from "@/store/uiStateStore";
import { isDemoMode, isServerMode } from "@/utils/modes";

const SIDEBAR_MIN = 150;

// As high as the command button next to them.
const HEADER_BUTTON =
  "flex size-control items-center justify-center rounded-field text-content-soft hover:bg-hover hover:text-base-content max-sm:size-11 [&_svg]:size-4.5";

const NAV_BUTTON =
  "flex h-[calc(var(--control-height)-6px)] items-center gap-2 rounded-[max(0px,calc(var(--radius-field)-2px))] px-3 text-sm font-medium text-content-muted hover:text-base-content aria-[current=page]:bg-base-300 aria-[current=page]:text-base-content [&_svg]:size-4";

const NAV_BADGE =
  "rounded-full bg-primary px-1.5 text-xs leading-4.5 font-semibold text-primary-content tabular-nums";

// The side panel holds the tags, and opens from the bar at the bottom of a phone.
const BOTTOM_BUTTON =
  "relative flex h-13 flex-1 flex-col items-center justify-center gap-1 rounded-field text-xs text-content-muted aria-[current=page]:text-primary-text aria-pressed:text-primary-text [&_svg]:size-5";

const LARGEST_PAGE_KEY = "overview:largest-files";

const IS_MAC = /Mac|iP(hone|ad|od)/.test(navigator.userAgent);

// The palette stays closed over the file viewer and the other modals.
const hasOpenModal = () =>
  document.querySelector(".modal-open, [data-file-viewer]") !== null;

const MainScreen = () => {
  const { setCredentials, setAuthenticated } = useApiActions();
  const {
    setPage,
    setActiveFileId,
    setSelectedFiles,
    addVirtualPage,
    updateVirtualPage,
  } = usePageActions();
  const { setSearchTags, performSearch } = useSearchActions();
  const { setSidebarHidden, setSidebarWidthPercent } = useUIStateActions();
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showPalette, setShowPalette] = useState(false);
  const [showOverview, setShowOverview] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const inboxCount = useInboxStore((state) => state.fileIds?.length ?? 0);
  const { loadInbox } = useInboxActions();
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [showDemoModal, setShowDemoModal] = useState(isDemoMode);
  const [sidebarWidth, setSidebarWidth] = useState({
    // The side panel covers the files on a phone, so it starts closed there.
    hidden:
      useUIStateStore.getState().sidebarHidden || matchesMedia(PHONE_QUERY),
    percent: useUIStateStore.getState().sidebarWidthPercent,
    pixels: 0,
    lastX: -1,
  });
  const isPhone = useMediaQuery(PHONE_QUERY);
  setSidebarHidden(sidebarWidth.hidden);
  setSidebarWidthPercent(sidebarWidth.percent);
  const mainRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = useCallback((event: MouseEvent) => {
    setSidebarWidth((current) => {
      if (!mainRef.current) {
        return current;
      }
      event.preventDefault();
      event.stopPropagation();
      const movementX = event.pageX - current.lastX;
      if (current.hidden) {
        const clientLeft = mainRef.current.getBoundingClientRect().left;
        const pixels = event.pageX - clientLeft - 5;
        if (pixels > SIDEBAR_MIN) {
          return {
            ...current,
            hidden: false,
            percent: (pixels / mainRef.current.clientWidth) * 100,
            pixels,
            lastX: event.pageX,
          };
        } else {
          return current;
        }
      } else {
        const pixels = current.pixels + movementX;
        if (pixels < SIDEBAR_MIN) {
          return {
            ...current,
            hidden: true,
            lastX: event.pageX,
          };
        } else {
          return {
            ...current,
            percent: (pixels / mainRef.current.clientWidth) * 100,
            pixels,
            lastX: event.pageX,
          };
        }
      }
    });
  }, []);
  const handleMouseUp = useCallback(() => {
    window.removeEventListener("mousemove", handleMouseMove);
    window.removeEventListener("mouseup", handleMouseUp);
  }, [handleMouseMove]);
  const handleMouseDown = useCallback(
    (event: React.MouseEvent) => {
      event.preventDefault();
      event.stopPropagation();
      setSidebarWidth((current) => ({ ...current, lastX: event.pageX }));
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
    },
    [handleMouseMove, handleMouseUp],
  );
  const handleDoubleClick = useCallback(() => {
    setSidebarWidth((value) => ({ ...value, hidden: !value.hidden }));
  }, []);

  const closeSidebar = useCallback(() => {
    setSidebarWidth((value) => ({ ...value, hidden: true }));
  }, []);

  useLayoutEffect(() => {
    const adjustSidebarWidth = () => {
      setSidebarWidth((current) => {
        if (!mainRef.current) {
          return current;
        }
        const pixels = (current.percent * mainRef.current.clientWidth) / 100;
        return {
          ...current,
          pixels: pixels < SIDEBAR_MIN ? SIDEBAR_MIN : pixels,
        };
      });
    };

    adjustSidebarWidth();

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(adjustSidebarWidth);
      if (mainRef.current) {
        resizeObserver.observe(mainRef.current);
      }
    } else {
      window.addEventListener("resize", adjustSidebarWidth);
    }

    return () => {
      if (resizeObserver) {
        resizeObserver.disconnect();
      } else {
        window.removeEventListener("resize", adjustSidebarWidth);
      }
    };
  }, []);

  useEffect(() => {
    loadInbox().catch((error) =>
      console.error("Failed to load the inbox:", error),
    );
  }, [loadInbox]);

  const logOut = async () => {
    setCredentials("", "");
    if (isServerMode) {
      await fetch("/logout", {
        method: "POST",
      });
    }
    setAuthenticated(false);
  };

  const commandGroups = useCommands({
    openReview: () => setShowReview(true),
    openOverview: () => setShowOverview(true),
    openLibrary: () => setShowOverview(false),
    toggleSidePanel: handleDoubleClick,
    openSettings: () => setShowSettingsModal(true),
    openAbout: () => setShowAboutModal(true),
    logOut,
  });

  // Opens from a text field too, unlike the other shortcuts.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key.toLowerCase() === "k" &&
        (event.ctrlKey || event.metaKey) &&
        !event.altKey &&
        !event.shiftKey
      ) {
        event.preventDefault();
        setShowPalette((shown) => !shown && !hasOpenModal());
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const searchTag = (tag: string) => {
    setShowOverview(false);
    setPage(SEARCH_PAGE_KEY, "search");
    setSearchTags([tag]);
    // With auto-search, changing the tags starts the search.
    if (!useSearchStore.getState().autoSearch) performSearch();
  };

  // Opens the files of the overview in a page, with one of them selected.
  const openOverviewFile = (fileIds: number[], fileId: number) => {
    if (usePageStore.getState().virtualPages[LARGEST_PAGE_KEY]) {
      updateVirtualPage(LARGEST_PAGE_KEY, { fileIds });
    } else {
      addVirtualPage(LARGEST_PAGE_KEY, { name: "Largest files", fileIds });
    }
    setPage(LARGEST_PAGE_KEY, "virtual");
    setSelectedFiles(LARGEST_PAGE_KEY, [fileId]);
    setActiveFileId(LARGEST_PAGE_KEY, fileId);
    setShowOverview(false);
  };

  const isPanelOpen = isPhone && !sidebarWidth.hidden && !showOverview;

  const navItems = [
    {
      label: "Library",
      icon: <LibraryIcon />,
      isCurrent: !showOverview,
      onClick: () => setShowOverview(false),
    },
    {
      label: "Review",
      icon: <ListChecksIcon />,
      badge: inboxCount > 999 ? "999+" : inboxCount || undefined,
      onClick: () => setShowReview(true),
    },
    {
      label: "Overview",
      icon: <ChartPieIcon />,
      isCurrent: showOverview,
      onClick: () => setShowOverview(true),
    },
  ];

  const menus: MenuBarMenu[] = [
    {
      label: "Tucana",
      imageUrl: logoUrl,
      items: [
        {
          id: "settings",
          label: "Settings",
          icon: <SettingsIcon />,
          onClick: () => setShowSettingsModal(true),
        },
        {
          id: "about",
          label: "About Tucana",
          icon: <InfoIcon />,
          onClick: () => setShowAboutModal(true),
        },
        {
          id: "divider",
          label: "",
          divider: true,
        },
        {
          id: "logout",
          label: "Log out",
          icon: <LogOutIcon />,
          onClick: logOut,
        },
      ],
    },
  ];

  return (
    <div
      className="flex h-dvh flex-col bg-base-200 text-base-content"
      ref={mainRef}
    >
      <header className="flex h-[calc(var(--control-height)+20px)] shrink-0 items-center gap-3 px-gutter max-sm:h-15 max-sm:gap-2">
        <div className="flex items-center gap-3 sm:flex-1 max-sm:gap-0">
          <MenuBar menus={menus} />
          <nav
            aria-label="Main"
            className="flex gap-0.5 rounded-field border border-line p-0.5 max-sm:hidden"
          >
            {navItems.map(({ label, icon, badge, isCurrent, onClick }) => (
              <button
                key={label}
                type="button"
                className={NAV_BUTTON}
                title={label}
                aria-current={isCurrent ? "page" : undefined}
                onClick={onClick}
              >
                {icon}
                <span className="max-lg:sr-only">{label}</span>
                {badge && <span className={NAV_BADGE}>{badge}</span>}
              </button>
            ))}
          </nav>
        </div>
        <button
          type="button"
          className="flex h-control min-w-0 flex-[0_1_24rem] items-center gap-2.5 rounded-field border border-line bg-base-100 px-3 text-sm text-content-muted hover:border-edge hover:text-content-soft focus-visible:outline-2 focus-visible:outline-primary-text max-sm:h-11 max-sm:flex-1"
          aria-haspopup="dialog"
          onClick={() => setShowPalette(true)}
        >
          <SearchIcon className="size-4 shrink-0" />
          <span className="flex-1 truncate text-left">
            Go to a tag or run a command
          </span>
          <kbd className="rounded border border-edge px-1.5 font-mono text-xs leading-5 max-sm:hidden">
            {IS_MAC ? "⌘" : "Ctrl"} K
          </kbd>
        </button>
        <div className="flex justify-end gap-1 sm:flex-1">
          <button
            type="button"
            className={`${HEADER_BUTTON} aria-pressed:text-primary-text max-sm:hidden`}
            disabled={showOverview}
            aria-label="Side panel"
            title={sidebarWidth.hidden ? "Show side panel" : "Hide side panel"}
            aria-pressed={!sidebarWidth.hidden}
            onClick={handleDoubleClick}
          >
            <PanelLeftIcon />
          </button>
          <button
            type="button"
            className={`${HEADER_BUTTON} max-sm:border max-sm:border-line max-sm:bg-base-100`}
            aria-label="Settings"
            title="Settings"
            onClick={() => setShowSettingsModal(true)}
          >
            <SettingsIcon />
          </button>
        </div>
      </header>
      {showOverview && (
        <Overview
          isPaused={showReview}
          onReview={() => setShowReview(true)}
          onSearch={searchTag}
          onOpenFile={openOverviewFile}
        />
      )}
      <div
        className={`flex flex-1 overflow-hidden px-gutter ${showOverview ? "hidden" : ""}`}
      >
        {sidebarWidth.hidden || isPhone ? undefined : (
          <div
            className="overflow-y-auto"
            style={{ width: sidebarWidth.pixels || `${sidebarWidth.percent}%` }}
          >
            <Sidebar />
          </div>
        )}
        <div className="w-gutter shrink-0 cursor-ew-resize max-sm:hidden">
          <svg
            width="10"
            height="100%"
            viewBox="0 0 10 20"
            className="w-full opacity-0 hover:opacity-100"
            onMouseDown={handleMouseDown}
            onDoubleClick={handleDoubleClick}
          >
            <circle cx="5" cy="2" r="2" fill="currentColor" opacity="0.4" />
            <circle cx="5" cy="8" r="2" fill="currentColor" opacity="0.4" />
            <circle cx="5" cy="14" r="2" fill="currentColor" opacity="0.4" />
          </svg>
        </div>
        <div className="flex-1 overflow-hidden">
          {!showOverview && <TabView />}
        </div>
      </div>

      {!showOverview && (
        <div className="shrink-0 px-gutter">
          <StatusBar />
        </div>
      )}

      {isPanelOpen && <PhonePanel onClose={closeSidebar} />}
      <nav
        aria-label="Main"
        className="flex shrink-0 border-t border-line px-1.5 pt-1 pb-[max(4px,env(safe-area-inset-bottom))] sm:hidden"
      >
        {navItems.map(({ label, icon, badge, isCurrent, onClick }) => (
          <Fragment key={label}>
            <button
              type="button"
              className={BOTTOM_BUTTON}
              aria-current={
                isCurrent && !(label === "Library" && isPanelOpen)
                  ? "page"
                  : undefined
              }
              onClick={() => {
                closeSidebar();
                onClick();
              }}
            >
              {icon}
              {label}
              {badge && (
                <span
                  className={`${NAV_BADGE} absolute top-0 left-[calc(50%+9px)]`}
                >
                  {badge}
                </span>
              )}
            </button>
            {label === "Library" && (
              <button
                type="button"
                className={BOTTOM_BUTTON}
                aria-pressed={isPanelOpen}
                onClick={() => {
                  setSidebarWidth((value) => ({
                    ...value,
                    hidden: isPanelOpen,
                  }));
                  setShowOverview(false);
                }}
              >
                <TagIcon />
                Tags
              </button>
            )}
          </Fragment>
        ))}
      </nav>

      <CommandPalette
        open={showPalette}
        onOpenChange={setShowPalette}
        commandGroups={commandGroups}
        onPickTag={searchTag}
      />
      {showReview && <ReviewScreen onClose={() => setShowReview(false)} />}
      <PopupPanel />
      <ContextMenu />
      <ToastContainer />
      <TranscriptionTranscriptModal />
      {showAboutModal && (
        <AboutModal onClose={() => setShowAboutModal(false)} />
      )}
      {showSettingsModal && (
        <SettingsModal onClose={() => setShowSettingsModal(false)} />
      )}
      {showDemoModal && <DemoModal onClose={() => setShowDemoModal(false)} />}
    </div>
  );
};

export default MainScreen;
