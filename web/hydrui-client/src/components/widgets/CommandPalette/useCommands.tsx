import {
  ChartPieIcon,
  CopyIcon,
  FolderIcon,
  GalleryHorizontalEndIcon,
  InfoIcon,
  LayoutGridIcon,
  ListChecksIcon,
  LogOutIcon,
  MoonIcon,
  PanelLeftIcon,
  RefreshCwIcon,
  SearchIcon,
  SettingsIcon,
  SunIcon,
  Table2Icon,
} from "lucide-react";
import type { ReactNode } from "react";

import { type Tab, useTabs } from "@/hooks/useTabs";
import { usePageStore } from "@/store/pageStore";
import { usePreferencesActions } from "@/store/preferencesStore";

export interface Command {
  id: string;
  label: string;
  icon: ReactNode;
  hint?: string | undefined;
  isTag?: boolean;
  run: () => void;
}

export interface CommandGroup {
  label: string;
  items: Command[];
}

interface AppActions {
  openReview: () => void;
  openOverview: () => void;
  // Leaves the overview, for the commands about the files of a page.
  openLibrary: () => void;
  toggleSidePanel: () => void;
  openSettings: () => void;
  openAbout: () => void;
  logOut: () => void;
}

const PAGE_ICONS: Record<Tab["type"], ReactNode> = {
  search: <SearchIcon />,
  hydrus: <FolderIcon />,
  virtual: <CopyIcon />,
};

// Pages that hold files, with the names of the pages around them.
function listPages(tabs: Tab[], parents: string[] = []): [string, Tab][] {
  return tabs.flatMap((tab) => {
    const path = [...parents, tab.name];
    return tab.tabs.length > 0
      ? listPages(tab.tabs, path)
      : [[path.join(" / "), tab] as [string, Tab]];
  });
}

export function useCommands({
  openReview,
  openOverview,
  openLibrary,
  toggleSidePanel,
  openSettings,
  openAbout,
  logOut,
}: AppActions): CommandGroup[] {
  const tabs = useTabs();
  const {
    activePageKey,
    pageType,
    actions: { setPage, refreshPage },
  } = usePageStore();
  const { setFileLayout, setAppearance } = usePreferencesActions();

  const showAs = (layout: Parameters<typeof setFileLayout>[0]) => {
    openLibrary();
    setFileLayout(layout);
  };

  return [
    {
      label: "Go to",
      items: [
        {
          id: "review",
          label: "Review the inbox",
          icon: <ListChecksIcon />,
          run: openReview,
        },
        {
          id: "overview",
          label: "Open the overview",
          icon: <ChartPieIcon />,
          run: openOverview,
        },
        ...listPages(tabs).map(([name, { key, type }]) => ({
          id: `page-${key}`,
          label: name,
          icon: PAGE_ICONS[type],
          run: () => {
            openLibrary();
            setPage(key, type);
          },
        })),
      ],
    },
    {
      label: "View",
      items: [
        {
          id: "mosaic",
          label: "Show as mosaic",
          icon: <GalleryHorizontalEndIcon />,
          run: () => showAs("mosaic"),
        },
        {
          id: "grid",
          label: "Show as grid",
          icon: <LayoutGridIcon />,
          run: () => showAs("grid"),
        },
        {
          id: "table",
          label: "Show as table",
          icon: <Table2Icon />,
          run: () => showAs("table"),
        },
        {
          id: "side-panel",
          label: "Show or hide the side panel",
          icon: <PanelLeftIcon />,
          run: toggleSidePanel,
        },
        {
          id: "refresh",
          label: "Refresh this page",
          icon: <RefreshCwIcon />,
          run: () => {
            if (activePageKey) refreshPage(activePageKey, pageType);
          },
        },
      ],
    },
    {
      label: "Theme",
      items: [
        {
          id: "midnight",
          label: "Midnight",
          icon: <MoonIcon />,
          run: () => setAppearance({ theme: "midnight" }),
        },
        {
          id: "black",
          label: "Black",
          icon: <MoonIcon />,
          run: () => setAppearance({ theme: "black" }),
        },
        {
          id: "light",
          label: "Light",
          icon: <SunIcon />,
          run: () => setAppearance({ theme: "light" }),
        },
      ],
    },
    {
      label: "Tucana",
      items: [
        {
          id: "settings",
          label: "Settings",
          icon: <SettingsIcon />,
          run: openSettings,
        },
        {
          id: "about",
          label: "About Tucana",
          icon: <InfoIcon />,
          run: openAbout,
        },
        { id: "logout", label: "Log out", icon: <LogOutIcon />, run: logOut },
      ],
    },
  ];
}
