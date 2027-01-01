import ModalBackdrop from "@/components/widgets/ModalBackdrop/ModalBackdrop";
import {
  DatabaseIcon,
  DownloadIcon,
  ExternalLinkIcon,
  MinusIcon,
  PencilIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";
import { FocusTrap } from "focus-trap-react";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { ErrorBoundary } from "react-error-boundary";

import EditColorModal from "@/components/modals/EditColorModal/EditColorModal";
import FileTypeInput from "@/components/widgets/FileTypeInput/FileTypeInput";
import ModelInput from "@/components/widgets/ModelInput/ModelInput";
import { SearchBar } from "@/components/widgets/PageView/SearchBar";
import ProviderTranscriptionOptions from "@/components/widgets/ProviderTranscriptionOptions/ProviderTranscriptionOptions";
import PushButton from "@/components/widgets/PushButton/PushButton";
import SystemPromptInput from "@/components/widgets/SystemPromptInput/SystemPromptInput";
import { HydrusFileType, filetypeEnumToString } from "@/constants/filetypes";
import { MODEL_DOWNLOADS_URL } from "@/constants/links";
import { useShortcut } from "@/hooks/useShortcut";
import {
  ProviderConfig,
  canonicalizeLanguageTag,
  createProvider,
  resolveProviderTranscriptionDefaults,
  serverLLMProvider,
} from "@/llm";
import { useApiStore } from "@/store/apiStore";
import { useLLMStore } from "@/store/llmStore";
import { useModelMetaStore } from "@/store/modelMetaStore";
import { usePageStore } from "@/store/pageStore";
import { SEARCH_PAGE_KEY, flattenHydrusPages } from "@/store/pageUtils";
import { usePreferencesStore } from "@/store/preferencesStore";
import { useSearchStore } from "@/store/searchStore";
import { useToastActions } from "@/store/toastStore";
import { isServerMode } from "@/utils/modes";
import * as resolveTagColor from "@/utils/tagColors";

import AddTagModelModal from "../AddTagModelModal/AddTagModelModal";
import SetViewerOverrideModal from "../SetViewerOverrideModal/SetViewerOverrideModal";
import AppearanceSettings from "./AppearanceSettings";
import { SettingsRow, SettingsSection } from "./SettingsSection";

interface SettingsModalProps {
  onClose: () => void;
}

type TabType = "general" | "appearance" | "pageview" | "fileview" | "models";

function SettingsModal({ onClose }: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<TabType>("general");
  const [editingColor, setEditingColor] = useState<string | boolean>();
  const [showAddTagsModelModal, setShowAddTagsModelModal] = useState(false);
  const [editingViewerOverrideFileType, setEditingViewerOverrideFileType] =
    useState<HydrusFileType>();
  const [
    editingPreviewerOverrideFileType,
    setEditingPreviewerOverrideFileType,
  ] = useState<HydrusFileType>();

  const {
    actions: { setAuthenticated },
    baseUrl,
  } = useApiStore();

  const logout = useCallback(() => {
    setAuthenticated(false);
  }, [setAuthenticated]);

  useShortcut({
    Escape: onClose,
  });

  return (
    <FocusTrap focusTrapOptions={{ allowOutsideClick: true }}>
      <div className="modal-open modal z-50">
        {/* Backdrop */}
        <ModalBackdrop onClick={onClose} />

        {/* Modal */}
        <div className="modal-box grid h-[min(680px,calc(100dvh-2rem))] w-[calc(100%-2rem)] max-w-[900px] grid-cols-[200px_1fr] grid-rows-[auto_1fr_auto] overflow-hidden border border-edge p-0 shadow-popup max-sm:h-dvh max-sm:max-h-none max-sm:w-full max-sm:grid-cols-[1fr_auto] max-sm:grid-rows-[auto_auto_1fr_auto] max-sm:rounded-none max-sm:border-none">
          {/* Header */}
          <div className="col-span-full grid grid-cols-subgrid items-center">
            <h2 className="bg-base-200 px-5 pt-4 pb-3 text-lg font-semibold max-sm:bg-transparent">
              Settings
            </h2>
            <button
              onClick={onClose}
              className="btn mr-4 btn-square justify-self-end btn-ghost text-content-muted btn-sm hover:text-base-content"
              aria-label="Close"
            >
              <XIcon className="size-5" />
            </button>
          </div>

          {/* Tabs */}
          <div className="row-[2_/_-1] bg-base-200 max-sm:col-span-full max-sm:row-[2] max-sm:overflow-x-auto max-sm:bg-transparent">
            <div className="flex flex-col gap-0.5 px-2.5 max-sm:flex-row max-sm:pb-4">
              <button
                onClick={() => setActiveTab("general")}
                className={`h-[calc(var(--control-height)+4px)] rounded-field px-2.5 text-left text-sm whitespace-nowrap ${
                  activeTab === "general"
                    ? "bg-primary text-primary-content"
                    : "text-content-soft hover:bg-hover"
                }`}
              >
                General
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("appearance")}
                className={`h-[calc(var(--control-height)+4px)] rounded-field px-2.5 text-left text-sm whitespace-nowrap ${
                  activeTab === "appearance"
                    ? "bg-primary text-primary-content"
                    : "text-content-soft hover:bg-hover"
                }`}
              >
                Appearance
              </button>
              <button
                onClick={() => setActiveTab("pageview")}
                className={`h-[calc(var(--control-height)+4px)] rounded-field px-2.5 text-left text-sm whitespace-nowrap ${
                  activeTab === "pageview"
                    ? "bg-primary text-primary-content"
                    : "text-content-soft hover:bg-hover"
                }`}
              >
                Page View
              </button>
              <button
                onClick={() => setActiveTab("fileview")}
                className={`h-[calc(var(--control-height)+4px)] rounded-field px-2.5 text-left text-sm whitespace-nowrap ${
                  activeTab === "fileview"
                    ? "bg-primary text-primary-content"
                    : "text-content-soft hover:bg-hover"
                }`}
              >
                File View
              </button>
              <button
                onClick={() => setActiveTab("models")}
                className={`h-[calc(var(--control-height)+4px)] rounded-field px-2.5 text-left text-sm whitespace-nowrap ${
                  activeTab === "models"
                    ? "bg-primary text-primary-content"
                    : "text-content-soft hover:bg-hover"
                }`}
              >
                Models
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-auto px-6 pb-6 max-sm:col-span-full max-sm:px-4 max-sm:pb-4">
            {activeTab === "general" && (
              <>
                <SettingsSection title="Connection">
                  {isServerMode ? (
                    <>
                      <p>Connected to the Tucana Server.</p>
                      <div>
                        <PushButton onClick={logout} variant="danger">
                          Log Out
                        </PushButton>
                      </div>
                    </>
                  ) : (
                    <>
                      <p>Currently connnected to {baseUrl}.</p>
                      <div>
                        <PushButton onClick={logout} variant="danger">
                          Log Out
                        </PushButton>
                      </div>
                    </>
                  )}
                </SettingsSection>
                <StartupSettings />
                <PrivacySettings />
                <TagColorsEditor editColor={setEditingColor} />
              </>
            )}
            {activeTab === "appearance" && <AppearanceSettings />}
            {activeTab === "pageview" && (
              <>
                <PageViewSettings />
              </>
            )}
            {activeTab === "fileview" && (
              <>
                <FileViewSettings
                  setEditingViewerOverrideFileType={
                    setEditingViewerOverrideFileType
                  }
                  setEditingPreviewerOverrideFileType={
                    setEditingPreviewerOverrideFileType
                  }
                />
              </>
            )}
            {activeTab === "models" && (
              <>
                <ErrorBoundary
                  fallbackRender={({ error }) => (
                    <p>
                      An error occurred in the model manager: {String(error)}
                    </p>
                  )}
                >
                  <ModelsManager
                    setShowAddTagsModelModal={setShowAddTagsModelModal}
                  />
                </ErrorBoundary>
                <ErrorBoundary
                  fallbackRender={({ error }) => (
                    <p>
                      An error occurred in the model provider settings:{" "}
                      {String(error)}
                    </p>
                  )}
                >
                  <LanguageModelProviderSettings />
                </ErrorBoundary>
              </>
            )}
          </div>
          <div className="flex justify-end gap-3 border-t border-line px-6 py-3 max-sm:col-span-full">
            <PushButton onClick={onClose} variant="secondary">
              Close
            </PushButton>
          </div>
        </div>

        {/* Edit color modal */}
        {editingColor !== undefined && (
          <EditColorModal
            namespace={editingColor}
            onClose={() => setEditingColor(undefined)}
          />
        )}

        {/* Add tag model modal */}
        {showAddTagsModelModal ? (
          <AddTagModelModal onClose={() => setShowAddTagsModelModal(false)} />
        ) : undefined}

        {/* Set viewer override modal */}
        {editingViewerOverrideFileType !== undefined && (
          <SetViewerOverrideModal
            fileType={editingViewerOverrideFileType}
            isPreview={false}
            onClose={() => setEditingViewerOverrideFileType(undefined)}
          />
        )}

        {/* Set previewer override modal */}
        {editingPreviewerOverrideFileType !== undefined && (
          <SetViewerOverrideModal
            fileType={editingPreviewerOverrideFileType}
            isPreview={true}
            onClose={() => setEditingPreviewerOverrideFileType(undefined)}
          />
        )}
      </div>
    </FocusTrap>
  );
}

export default SettingsModal;

function StartupSettings() {
  const {
    startupTabMode,
    startupPageKey,
    startupSearchMode,
    startupSearchTags,
    searchOnStartup,
    actions: {
      setStartupTabMode,
      setStartupPageKey,
      setStartupSearchMode,
      setStartupSearchTags,
      addStartupSearchTag,
      removeStartupSearchTag,
      setSearchOnStartup,
    },
  } = usePreferencesStore();
  const pages = usePageStore((state) => state.pages);
  const currentSearchTags = useSearchStore((state) => state.searchTags);
  const [queryEditorRevision, setQueryEditorRevision] = useState(0);
  const pageOptions = flattenHydrusPages(pages);
  const startupPageAvailable = pageOptions.some(
    ({ key }) => key === startupPageKey,
  );

  const handleStartupTabChange = (
    event: React.ChangeEvent<HTMLSelectElement>,
  ) => {
    const pageKey = event.currentTarget.value;
    if (pageKey === "") {
      setStartupTabMode("last");
    } else {
      setStartupPageKey(pageKey);
      setStartupTabMode("specific");
    }
  };

  return (
    <SettingsSection title="Startup">
      <p>These options take effect the next time Tucana loads.</p>
      <SettingsRow label="Open tab" htmlFor="startup-tab">
        <select
          id="startup-tab"
          className="select w-full max-w-md"
          value={startupTabMode === "last" ? "" : startupPageKey}
          onChange={handleStartupTabChange}
        >
          <option value="">Last viewed tab</option>
          <optgroup label="Specific tab">
            <option value={SEARCH_PAGE_KEY}>Search</option>
            {startupTabMode === "specific" &&
              startupPageKey !== SEARCH_PAGE_KEY &&
              !startupPageAvailable && (
                <option value={startupPageKey}>
                  Unavailable Hydrus tab (will use Search)
                </option>
              )}
            {pageOptions.map(({ key, label }) => (
              <option key={key} value={key}>
                Hydrus: {label}
              </option>
            ))}
          </optgroup>
        </select>
      </SettingsRow>
      <SettingsRow label="Search query" htmlFor="startup-search-query">
        <select
          id="startup-search-query"
          className="select w-full max-w-md"
          value={startupSearchMode}
          onChange={(event) =>
            setStartupSearchMode(
              event.currentTarget.value === "specific" ? "specific" : "last",
            )
          }
        >
          <option value="last">Last search query</option>
          <option value="specific">Specific search query</option>
        </select>
      </SettingsRow>
      {startupSearchMode === "specific" && (
        <div className="relative ml-47 max-w-112 max-sm:ml-0">
          <SearchBar
            key={queryEditorRevision}
            searchTags={startupSearchTags}
            addSearchTag={addStartupSearchTag}
            removeSearchTag={removeStartupSearchTag}
          />
          <div className="mt-2 flex gap-2">
            <PushButton
              className="px-3"
              variant="secondary"
              onClick={() => {
                setStartupSearchTags(currentSearchTags);
                setQueryEditorRevision((revision) => revision + 1);
              }}
            >
              Use Current Query
            </PushButton>
            <PushButton
              className="px-3"
              variant="muted"
              disabled={startupSearchTags.length === 0}
              onClick={() => {
                setStartupSearchTags([]);
                setQueryEditorRevision((revision) => revision + 1);
              }}
            >
              Clear
            </PushButton>
          </div>
        </div>
      )}
      <div>
        <label>
          <input
            type="checkbox"
            className="toggle mr-1.5"
            checked={searchOnStartup}
            onChange={(event) =>
              setSearchOnStartup(event.currentTarget.checked)
            }
          />{" "}
          Run the search automatically when Tucana loads
        </label>
      </div>
    </SettingsSection>
  );
}

function PrivacySettings() {
  const {
    allowTokenPassing,
    actions: { setAllowTokenPassing },
  } = usePreferencesStore();

  return (
    <SettingsSection title="Privacy and Security">
      <p>
        Some actions (e.g. the &ldquo;Open in Photopea&rdquo; action) may need
        to pass information containing your hydrus network token to external web
        applications, which is not secure.
        {isServerMode ? (
          <>
            {" "}
            Since you are currently using server mode, these actions will use
            one-time bridging instead, so this option is not used.
          </>
        ) : undefined}
      </p>
      <div>
        <label>
          <input
            type="checkbox"
            className="toggle mr-1.5"
            checked={allowTokenPassing}
            onChange={(e) => setAllowTokenPassing(e.currentTarget.checked)}
          />{" "}
          Allow actions that will pass my hydrus network token to external
          webapps.
        </label>
      </div>
    </SettingsSection>
  );
}

function PageViewSettings() {
  const {
    thumbnailSize,
    useVirtualViewport,
    eagerLoadThreshold,
    eagerLoadUpToThreshold,
    rememberResumedPages,
    actions: {
      setThumbnailSize: setThumbnailSizeState,
      setVirtualViewport,
      setEagerLoadThreshold: setEagerLoadThresholdState,
      setEagerLoadUpToThreshold,
      setRememberResumedPages,
    },
  } = usePreferencesStore();
  const [thumbnailSizeInput, setThumbnailSizeInput] = useState(thumbnailSize);

  const setThumbnailSize = (size: number) => {
    setThumbnailSizeState(size);
    setThumbnailSizeInput(size);
  };

  const [eagerLoadThresholdInput, setEagerLoadThresholdInput] =
    useState(eagerLoadThreshold);

  const setEagerLoadThreshold = (size: number) => {
    setEagerLoadThresholdState(size);
    setEagerLoadThresholdInput(size);
  };

  return (
    <>
      <SettingsSection title="Display">
        <SettingsRow label="Thumbnail Size">
          <input
            className="input w-[70px]"
            name="thumbnail-size"
            type="text"
            value={thumbnailSizeInput}
            onChange={(e) =>
              setThumbnailSizeInput(parseInt(e.target.value) || 0)
            }
            onBlur={() => setThumbnailSize(thumbnailSizeInput)}
          ></input>
          <input
            type="range"
            className="max-w-80 flex-1 accent-primary-edge"
            min={10}
            max={1000}
            step={10}
            value={thumbnailSize}
            onChange={(e) => setThumbnailSize(parseInt(e.target.value) || 0)}
          ></input>
        </SettingsRow>
        <div>
          <label>
            <input
              type="checkbox"
              className="toggle mr-1.5"
              checked={useVirtualViewport}
              onChange={(e) => setVirtualViewport(e.currentTarget.checked)}
            />{" "}
            Use Virtual Viewport
          </label>
          <p>
            Virtual viewport greatly improves performance in large pages, but
            can lead to increased scroll jank.
          </p>
        </div>
      </SettingsSection>
      <SettingsSection title="Processing">
        <SettingsRow
          label="Eager Load Threshold"
          htmlFor="eager-load-threshold"
        >
          <input
            className="input w-[70px]"
            id="eager-load-threshold"
            name="eager-load-threshold"
            type="text"
            value={eagerLoadThresholdInput}
            onChange={(e) =>
              setEagerLoadThresholdInput(parseInt(e.target.value) || 0)
            }
            onBlur={() => setEagerLoadThreshold(eagerLoadThresholdInput)}
          ></input>
        </SettingsRow>
        <p>
          Tucana eagerly loads all metadata for pages with up to{" "}
          {eagerLoadThreshold} files. By default, it will only load metadata for
          larger pages strictly on-demand. If you would rather Tucana load
          metadata for the first {eagerLoadThreshold} files on larger pages,
          enable the option below.
        </p>
        <label>
          <input
            type="checkbox"
            className="toggle mr-1.5"
            checked={eagerLoadUpToThreshold}
            onChange={(e) => setEagerLoadUpToThreshold(e.currentTarget.checked)}
          />{" "}
          Preload metadata up to the threshold on larger pages
        </label>
        <label>
          <input
            type="checkbox"
            className="toggle mr-1.5"
            checked={rememberResumedPages}
            onChange={(e) => setRememberResumedPages(e.currentTarget.checked)}
          />{" "}
          Automatically remember larger pages when I resume loading
        </label>
      </SettingsSection>
      <EagerLoadPagesSettings />
    </>
  );
}

function EagerLoadPagesSettings(): React.JSX.Element {
  const pages = usePageStore((state) => state.pages);
  const virtualPages = usePageStore((state) => state.virtualPages);
  const alwaysEagerLoadPageKeys = usePageStore(
    (state) => state.alwaysEagerLoadPageKeys,
  );
  const eagerLoadPageKeys = usePageStore((state) => state.eagerLoadPageKeys);
  const eagerLoadSearchTags = usePageStore(
    (state) => state.eagerLoadSearchTags,
  );
  const { addEagerLoadPageKey, removeEagerLoadPageKey } = usePageStore(
    (state) => state.actions,
  );
  const [selectedKey, setSelectedKey] = useState("");
  const manualKeys = new Set(alwaysEagerLoadPageKeys);
  const savedKeys = [...new Set([...manualKeys, ...eagerLoadPageKeys])];
  const pageOptions = [
    ...flattenHydrusPages(pages),
    ...Object.entries(virtualPages).map(([key, page]) => ({
      key,
      label: page.name,
    })),
    { key: SEARCH_PAGE_KEY, label: "Search (all queries)" },
  ];
  const pageNames = new Map(pageOptions.map(({ key, label }) => [key, label]));
  const availablePages = pageOptions.filter(({ key }) => !manualKeys.has(key));
  const canAdd = availablePages.some(({ key }) => key === selectedKey);

  return (
    <SettingsSection title="Eager Load Pages">
      <p>
        Pages added here will load all metadata entirely regardless of
        threshold.
      </p>
      {savedKeys.length === 0 ? (
        <div className="flex max-h-[200px] min-h-[100px] flex-col gap-1 overflow-y-auto rounded-field border border-base-300 bg-base-200/60 p-1">
          <p className="flex items-center justify-between rounded-field px-2 py-1 hover:bg-base-300">
            No pages saved.
          </p>
        </div>
      ) : (
        <ul className="flex max-h-[200px] min-h-[100px] flex-col gap-1 overflow-y-auto rounded-field border border-base-300 bg-base-200/60 p-1">
          {savedKeys.map((key) => {
            let label = pageNames.get(key) ?? key;
            if (
              key === SEARCH_PAGE_KEY &&
              !manualKeys.has(key) &&
              eagerLoadSearchTags !== null
            ) {
              const query = eagerLoadSearchTags.join(", ") || "all files";
              label = `Search (${query})`;
            }

            return (
              <li
                className="flex items-center justify-between rounded-field px-2 py-1 hover:bg-base-300"
                key={key}
              >
                <span className="wrap-anywhere">{label}</span>
                <button
                  type="button"
                  className="size-6 shrink-0 p-1 text-content-muted hover:text-red-400 focus-visible:text-red-400"
                  aria-label={`Remove ${label}`}
                  title={`Remove ${label}`}
                  onClick={() => removeEagerLoadPageKey(key)}
                >
                  <MinusIcon aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <SettingsRow
        label="Page to add"
        htmlFor="eager-load-page"
        className="flex-wrap"
      >
        <select
          id="eager-load-page"
          className="select w-full max-w-md"
          value={canAdd ? selectedKey : ""}
          onChange={(e) => setSelectedKey(e.currentTarget.value)}
        >
          <option value="">Select a page</option>
          {availablePages.map(({ key, label }) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
        <PushButton
          variant="secondary"
          disabled={!canAdd}
          onClick={() => {
            addEagerLoadPageKey(selectedKey);
            setSelectedKey("");
          }}
        >
          Add
        </PushButton>
      </SettingsRow>
    </SettingsSection>
  );
}

function FileViewSettings({
  setEditingViewerOverrideFileType,
  setEditingPreviewerOverrideFileType,
}: {
  setEditingViewerOverrideFileType: (fileType: HydrusFileType) => void;
  setEditingPreviewerOverrideFileType: (fileType: HydrusFileType) => void;
}) {
  return (
    <>
      <FileTypesEditor />
      <ViewerOverride edit={setEditingViewerOverrideFileType} />
      <PreviewerOverride edit={setEditingPreviewerOverrideFileType} />
    </>
  );
}

function FileTypesEditor() {
  const {
    autopreviewFileTypes,
    actions: {
      addAutopreviewFileType,
      removeAutopreviewFileType,
      resetAutopreviewFileTypes,
    },
  } = usePreferencesStore();

  return (
    <SettingsSection title="File Types to Automatically Preview">
      <FileTypeInput onAdd={addAutopreviewFileType} />
      <ul className="mb-2 flex max-h-50 min-h-25 flex-col gap-1 overflow-y-auto rounded-field border border-base-300 bg-base-200/60 p-1 focus:outline-2 focus:outline-offset-2 focus:outline-primary-text">
        {Array.from(autopreviewFileTypes)
          .sort()
          .map((fileType) => (
            <li
              className="flex items-center justify-between rounded-field px-2 py-1 hover:bg-base-300 [&>span]:grow"
              key={fileType}
            >
              {filetypeEnumToString.get(fileType)}
              <button
                onClick={() => removeAutopreviewFileType(fileType)}
                className="size-6 p-1 text-content-muted hover:text-red-400"
                title="Disable auto-preview for mimetype"
              >
                <MinusIcon className="h-4 w-4" />
              </button>
            </li>
          ))}
      </ul>
      <div>
        <PushButton variant="danger" onClick={resetAutopreviewFileTypes}>
          Reset to Default
        </PushButton>
      </div>
    </SettingsSection>
  );
}

function FileTypeOverrideList({
  edit,
  remove,
  overrides,
}: {
  edit: (fileType: HydrusFileType) => void;
  remove: (fileType: HydrusFileType) => void;
  overrides: Map<HydrusFileType, string>;
}) {
  return (
    <>
      <FileTypeInput onAdd={edit} />
      <ul className="mb-2 flex max-h-50 min-h-25 flex-col gap-1 overflow-y-auto rounded-field border border-base-300 bg-base-200/60 p-1 focus:outline-2 focus:outline-offset-2 focus:outline-primary-text">
        {Array.from(overrides.entries())
          .sort()
          .map(([fileType, viewer]) => (
            <li
              className="flex items-center justify-between rounded-field px-2 py-1 hover:bg-base-300 [&>span]:grow"
              key={fileType}
            >
              <span>
                <b>{filetypeEnumToString.get(fileType)}:</b> Use {viewer}
              </span>
              <button
                onClick={() => edit(fileType)}
                className="size-6 p-1 text-content-muted hover:text-primary-text"
                title="Edit override for mimetype"
              >
                <PencilIcon />
              </button>
              <button
                onClick={() => remove(fileType)}
                className="size-6 p-1 text-content-muted hover:text-red-400"
                title="Remove override for mimetype"
              >
                <MinusIcon />
              </button>
            </li>
          ))}
      </ul>
    </>
  );
}

function ViewerOverride({
  edit,
}: {
  edit: (fileType: HydrusFileType) => void;
}) {
  const {
    fileTypeViewerOverride,
    actions: { deleteFileTypeViewerOverride, clearFileTypeViewerOverrides },
  } = usePreferencesStore();

  return (
    <SettingsSection title="Override File Viewer for File Types">
      <FileTypeOverrideList
        edit={edit}
        remove={deleteFileTypeViewerOverride}
        overrides={fileTypeViewerOverride}
      />
      <div>
        <PushButton variant="danger" onClick={clearFileTypeViewerOverrides}>
          Clear
        </PushButton>
      </div>
    </SettingsSection>
  );
}

function PreviewerOverride({
  edit,
}: {
  edit: (fileType: HydrusFileType) => void;
}) {
  const {
    fileTypePreviewerOverride,
    actions: {
      deleteFileTypePreviewerOverride,
      clearFileTypePreviewerOverrides,
    },
  } = usePreferencesStore();

  return (
    <SettingsSection title="Override File Previewer for File Types">
      <FileTypeOverrideList
        edit={edit}
        remove={deleteFileTypePreviewerOverride}
        overrides={fileTypePreviewerOverride}
      />
      <div>
        <PushButton variant="danger" onClick={clearFileTypePreviewerOverrides}>
          Clear
        </PushButton>
      </div>
    </SettingsSection>
  );
}

const TagColorsEditor: React.FC<{
  editColor: (namespace: string | boolean | undefined) => void;
}> = ({ editColor }) => {
  const {
    tagColors,
    actions: { setNamespaceColor, clearNamespaceColor, resetNamespaceColors },
  } = usePreferencesStore();
  const { namespaceColors, defaultNamespacedColor } = tagColors;
  const namespaceInputRef = useRef<HTMLInputElement>(null);

  const handleInputKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (!namespaceInputRef.current) return;

      if (e.key === "Enter") {
        e.preventDefault();
        const namespaceToAdd = namespaceInputRef.current.value;
        namespaceInputRef.current.value = "";
        setNamespaceColor(namespaceToAdd, defaultNamespacedColor);
        editColor(namespaceToAdd);
      }
    },
    [defaultNamespacedColor, editColor, setNamespaceColor],
  );

  return (
    <SettingsSection title="Tag Namespace Colors">
      <div className="flex gap-2">
        <input
          ref={namespaceInputRef}
          type="text"
          className="input mb-2 flex-1"
          placeholder="Namespace to add..."
          onKeyDown={handleInputKeyDown}
        />
      </div>
      <ul className="mb-2 flex max-h-50 flex-col gap-1 overflow-y-auto rounded-field border border-base-300 bg-base-200/60 p-1 focus:outline-2 focus:outline-offset-2 focus:outline-primary-text">
        <li className="flex items-center justify-between rounded-field px-2 py-1 hover:bg-base-300">
          <ColorSwatch
            color={resolveTagColor.defaultNamespacedColor(tagColors)}
            onClick={() => editColor(true)}
          />
          <div className="mr-auto px-2">
            <em>default (namespace)</em>
          </div>
        </li>
        <li className="flex items-center justify-between rounded-field px-2 py-1 hover:bg-base-300">
          <ColorSwatch
            color={resolveTagColor.defaultUnnamespacedColor(tagColors)}
            onClick={() => editColor(false)}
          />
          <div className="mr-auto px-2">
            <em>default (no namespace)</em>
          </div>
        </li>
        {Object.keys(namespaceColors)
          .sort()
          .map((namespace) => (
            <li
              className="flex items-center justify-between rounded-field px-2 py-1 hover:bg-base-300"
              key={namespace}
            >
              <ColorSwatch
                color={resolveTagColor.namespaceColor(namespace, tagColors)}
                onClick={() => editColor(namespace)}
              />
              <div className="mr-auto px-2">{namespace}</div>
              <button
                onClick={() => clearNamespaceColor(namespace)}
                className="size-6 p-1 text-content-muted hover:text-red-400"
                title="Remove color from tag namespace"
              >
                <MinusIcon className="h-4 w-4" />
              </button>
            </li>
          ))}
      </ul>
      <div>
        <PushButton variant="danger" onClick={resetNamespaceColors}>
          Reset to Default
        </PushButton>
      </div>
    </SettingsSection>
  );
};

function ColorSwatch({
  color,
  onClick,
}: {
  color: string;
  onClick: () => void;
}) {
  return (
    <button
      className="block size-4 border border-edge"
      style={{ backgroundColor: color }}
      tabIndex={0}
      onClick={onClick}
    ></button>
  );
}

interface ModelsManagerProps {
  setShowAddTagsModelModal: (show: boolean) => void;
}

function ModelsManager({ setShowAddTagsModelModal }: ModelsManagerProps) {
  const {
    tagModels,
    tagModelNames,
    actions: {
      installTagModelFromBlob,
      clearInstalledFiles,
      downloadTagModel,
      uninstallTagModel,
      resetTagModels,
    },
  } = useModelMetaStore();
  const { addToast, removeToast } = useToastActions();

  const [isLoading, setIsLoading] = useState(false);

  const [usage, setUsage] = useState<StorageEstimate | null>(null);
  useEffect(() => {
    if (navigator.storage && navigator.storage.estimate) {
      navigator.storage.estimate().then((usage) => setUsage(usage));
    }
  }, [isLoading]);

  const zipInput = useRef<HTMLInputElement | null>(null);

  const [dropActive, setDropActive] = useState(false);

  const handleBlob = useCallback(
    async (blob: Blob) => {
      const toast = addToast("Attempting to install tag model...", "info", {
        duration: false,
      });
      setIsLoading(true);
      try {
        await installTagModelFromBlob(blob);
        addToast("Tag model successfully installed.", "success");
      } catch (e) {
        addToast(`Error installing model: ${e}`, "error");
      } finally {
        setIsLoading(false);
        removeToast(toast);
      }
    },
    [addToast, installTagModelFromBlob, removeToast],
  );

  const clearFiles = useCallback(
    async (name: string) => {
      setIsLoading(true);
      try {
        await clearInstalledFiles(name);
      } catch (e) {
        addToast(`Error clearing tag model files: ${e}`, "error");
      } finally {
        setIsLoading(false);
      }
    },
    [addToast, clearInstalledFiles],
  );

  const download = useCallback(
    async (name: string) => {
      const toast = addToast("Downloading tag model...", "info", {
        duration: false,
      });
      setIsLoading(true);
      try {
        await downloadTagModel(name);
        addToast("Tag model successfully downloaded.", "success");
      } catch (e) {
        addToast(`Error downloading tag model: ${e}`, "error");
      } finally {
        setIsLoading(false);
        removeToast(toast);
      }
    },
    [addToast, downloadTagModel, removeToast],
  );

  const reset = useCallback(async () => {
    setIsLoading(true);
    try {
      await resetTagModels();
    } catch (e) {
      addToast(`Error resetting all models: ${e}`, "error");
    } finally {
      setIsLoading(false);
    }
  }, [addToast, resetTagModels]);

  const uninstall = useCallback(
    async (name: string) => {
      setIsLoading(true);
      try {
        await uninstallTagModel(name);
      } catch (e) {
        addToast(`Error uninstalling tag model: ${e}`, "error");
      } finally {
        setIsLoading(false);
      }
    },
    [addToast, uninstallTagModel],
  );

  return (
    <>
      <SettingsSection title="Tagging Models">
        <p>
          Tucana can suggest tags for images using tagging models that run
          locally in your web browser. Please note that model weights are
          generally large, so using this feature will use some bandwidth and
          disk space.
        </p>
        {isServerMode ? (
          <p>
            <b>
              Since Tucana is running in server mode, it will not be able to
              fetch models on its own, as all external requests are blocked. You
              can still upload models here by dragging them in.
            </b>
          </p>
        ) : undefined}
        {usage && usage.usage && usage.quota ? (
          <p>
            You are currently using about{" "}
            {(usage.usage / 1024 / 1024).toFixed(2)} MiB (
            {((usage.usage / usage.quota) * 100).toFixed(2)}
            %) of your storage quota ({(usage.quota / 1024 / 1024).toFixed(2)}{" "}
            MiB).
          </p>
        ) : undefined}
        <div
          className="relative"
          onDragOver={(e) => {
            if (isLoading) {
              return;
            }
            e.preventDefault();
            setDropActive(true);
          }}
          onDragLeave={() => {
            if (isLoading) {
              return;
            }
            setDropActive(false);
          }}
          onDrop={(e) => {
            if (isLoading) {
              return;
            }
            e.preventDefault();
            e.stopPropagation();
            setDropActive(false);
            const file = e.dataTransfer?.files?.[0];
            if (file) {
              handleBlob(file);
            }
          }}
        >
          {dropActive && (
            <div className="absolute inset-0 flex items-center justify-center bg-edge opacity-75 select-none">
              Drop zipped models here to install.
            </div>
          )}
          <div className="flex h-[200px] flex-col gap-1 overflow-y-auto rounded-field border border-base-300 bg-base-200/60 p-1">
            {tagModelNames.map((name) => (
              <div
                className="flex items-center justify-between rounded-field px-2 py-1 hover:bg-base-300"
                key={name}
              >
                <div className="flex gap-2">
                  <DatabaseIcon className="size-6 shrink-0" />
                  {name}
                  {tagModels[name]?.url
                    ? tagModels[name].modelPath
                      ? " (cached)"
                      : " (not cached)"
                    : " (local)"}
                </div>
                <div className="flex items-center gap-2">
                  {tagModels[name]?.url ? (
                    tagModels[name].modelPath ? (
                      <button
                        onClick={() => clearFiles(name)}
                        className="size-6 p-1 text-content-muted hover:text-red-400"
                        title="Clear all cached files"
                        disabled={isLoading}
                      >
                        <Trash2Icon />
                      </button>
                    ) : (
                      <button
                        onClick={() => download(name)}
                        className="size-6 p-1 text-content-muted hover:text-green-400"
                        title="Download model into cache"
                        disabled={isLoading || isServerMode}
                      >
                        <DownloadIcon />
                      </button>
                    )
                  ) : undefined}

                  <button
                    onClick={() => uninstall(name)}
                    className="size-6 shrink-0 p-1 text-content-muted hover:text-red-400 focus-visible:text-red-400"
                    title="Remove model"
                    disabled={isLoading}
                  >
                    <MinusIcon />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="flex justify-start gap-3 pt-2">
          {isServerMode ? undefined : (
            <PushButton
              onClick={() => setShowAddTagsModelModal(true)}
              disabled={isLoading}
            >
              Add by URL...
            </PushButton>
          )}
          <PushButton
            onClick={() => {
              zipInput.current?.click();
            }}
            disabled={isLoading}
          >
            Install Zipped Model...
          </PushButton>
          <PushButton
            variant="danger"
            onClick={() => reset()}
            disabled={isLoading}
          >
            Reset All
          </PushButton>
          <input
            type="file"
            style={{ display: "none" }}
            accept="application/zip"
            ref={zipInput}
            onChange={(e) => {
              const file = e.currentTarget.files?.[0];
              if (file) {
                handleBlob(file);
              }
            }}
          />
          <a
            className="btn btn-primary"
            style={{ marginLeft: "auto" }}
            href={MODEL_DOWNLOADS_URL}
            target="_blank"
            rel="noreferrer"
          >
            <div className="flex items-center gap-2 whitespace-nowrap">
              Model Downloads
              <ExternalLinkIcon className="size-5" />
            </div>
          </a>
        </div>
      </SettingsSection>
    </>
  );
}

function LanguageModelProviderSettings() {
  const providers = useLLMStore((s) => s.providers);
  const selectedId = useLLMStore((s) => s.selectedProviderId);
  const defaultsByProvider = useLLMStore(
    (s) => s.providerTranscriptionDefaults,
  );
  const {
    addProvider,
    removeProvider,
    selectProvider,
    updateProvider,
    updateProviderTranscriptionDefaults,
  } = useLLMStore((s) => s.actions);
  const { addToast } = useToastActions();

  const handleAdd = () => {
    const id =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `p-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    addProvider({
      id,
      name: "New Provider",
      kind: "openai",
      baseUrl: "http://127.0.0.1:8080",
      apiKey: "",
      model: "",
    });
  };

  const fetchModels = async (config: ProviderConfig) => {
    try {
      const provider = createProvider(config);
      const models = await provider.listModels(new AbortController().signal);
      if (models.length === 0) {
        addToast("No models returned.", "warning");
        return;
      }
      addToast(`Found ${models.length} model(s).`, "success");
      if (!config.model && models[0]) {
        updateProvider(config.id, { model: models[0] });
      }
    } catch (e) {
      addToast(`Failed to list models: ${e}`, "error");
    }
  };

  if (isServerMode) {
    const provider = serverLLMProvider;
    return (
      <>
        <GlobalTranscriptionSettings />
        <SettingsSection title="Language Model Provider">
          <p>
            In server mode, language model connection settings and credentials
            are managed by Tucana Server.
          </p>
          {provider ? (
            <SettingsSection nested title={provider.name}>
              <SettingsRow label="Model" labelWidth="w-[100px]">
                <span>{provider.model}</span>
                <PushButton
                  onClick={() => fetchModels(provider)}
                  variant="secondary"
                >
                  Test
                </PushButton>
              </SettingsRow>
              <details className="[&>summary]:cursor-pointer [&>summary]:px-0 [&>summary]:py-2.5 [&>summary]:text-sm [&>summary]:font-medium [&>summary]:text-content-soft [&>summary]:select-none open:[&>summary]:mb-2.5 open:[&>summary]:text-base-content">
                <summary>Overrides</summary>
                <ProviderTranscriptionOptions
                  provider={provider}
                  value={resolveProviderTranscriptionDefaults(
                    defaultsByProvider[provider.id],
                  )}
                  onChange={(patch) =>
                    updateProviderTranscriptionDefaults(provider.id, patch)
                  }
                  allowModelOverride={false}
                />
              </details>
            </SettingsSection>
          ) : (
            <p>
              <em>No language model provider is configured on the server.</em>
            </p>
          )}
        </SettingsSection>
      </>
    );
  }

  return (
    <>
      <GlobalTranscriptionSettings />
      <SettingsSection title="Language Model Providers">
        <p>
          Some features, such as image transcription, can use models that are
          too large to run in your web browser. To use them, configure a model
          provider here. Currently only OpenAI-compatible APIs (e.g. llama.cpp,
          Ollama, OpenAI) are supported.
        </p>
        {providers.length === 0 ? (
          <p>
            <em>No providers configured.</em>
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {providers.map((p) => (
              <SettingsSection
                key={p.id}
                nested
                title={
                  <label className="flex cursor-pointer items-center gap-1.5">
                    <input
                      type="radio"
                      name="llm-selected"
                      className="accent-primary-edge"
                      checked={selectedId === p.id}
                      onChange={() => selectProvider(p.id)}
                    />
                    {p.name || "Unnamed"}
                  </label>
                }
              >
                <SettingsRow label="Name" labelWidth="w-[100px]">
                  <input
                    type="text"
                    className="input flex-1"
                    value={p.name}
                    onChange={(e) =>
                      updateProvider(p.id, { name: e.target.value })
                    }
                  />
                </SettingsRow>
                <SettingsRow label="Base URL" labelWidth="w-[100px]">
                  <input
                    type="text"
                    className="input flex-1"
                    value={p.baseUrl}
                    onChange={(e) =>
                      updateProvider(p.id, { baseUrl: e.target.value })
                    }
                  />
                </SettingsRow>
                <SettingsRow label="API Key" labelWidth="w-[100px]">
                  <input
                    type="password"
                    className="input flex-1"
                    value={p.apiKey}
                    onChange={(e) =>
                      updateProvider(p.id, { apiKey: e.target.value })
                    }
                  />
                </SettingsRow>
                <SettingsRow label="Model" labelWidth="w-[100px]">
                  <ModelInput
                    className="flex-1"
                    config={p}
                    value={p.model}
                    onChange={(model) => updateProvider(p.id, { model })}
                  />
                  <PushButton
                    onClick={() => fetchModels(p)}
                    variant="secondary"
                  >
                    Test
                  </PushButton>
                </SettingsRow>
                <details className="[&>summary]:cursor-pointer [&>summary]:px-0 [&>summary]:py-2.5 [&>summary]:text-sm [&>summary]:font-medium [&>summary]:text-content-soft [&>summary]:select-none open:[&>summary]:mb-2.5 open:[&>summary]:text-base-content">
                  <summary>Overrides</summary>
                  <ProviderTranscriptionOptions
                    provider={p}
                    value={resolveProviderTranscriptionDefaults(
                      defaultsByProvider[p.id],
                    )}
                    onChange={(patch) =>
                      updateProviderTranscriptionDefaults(p.id, patch)
                    }
                  />
                </details>
                <div className="flex justify-start gap-3 pt-2">
                  <PushButton
                    onClick={() => removeProvider(p.id)}
                    variant="danger"
                  >
                    Remove
                  </PushButton>
                </div>
              </SettingsSection>
            ))}
          </div>
        )}
        <div className="flex justify-start gap-3 pt-2">
          <PushButton onClick={handleAdd}>Add Provider</PushButton>
        </div>
      </SettingsSection>
    </>
  );
}

function GlobalTranscriptionSettings() {
  const systemPrompt = useLLMStore((s) => s.transcriptionSystemPrompt);
  const translationLanguage = useLLMStore((s) => s.translationLanguage);
  const { setTranscriptionSystemPrompt, setTranslationLanguage } = useLLMStore(
    (s) => s.actions,
  );
  const [languageInput, setLanguageInput] = useState(translationLanguage);
  const canonicalLanguage = canonicalizeLanguageTag(languageInput);

  useEffect(() => {
    setLanguageInput(translationLanguage);
  }, [translationLanguage]);

  return (
    <SettingsSection title="Image Transcription">
      <SettingsRow
        label="Translation language"
        htmlFor="settings-transcription-language"
      >
        <div className="flex flex-col gap-1">
          <input
            id="settings-transcription-language"
            className="input w-48 aria-invalid:border-red-500"
            type="text"
            value={languageInput}
            onChange={(event) => setLanguageInput(event.currentTarget.value)}
            onBlur={() => {
              if (canonicalLanguage) {
                setTranslationLanguage(canonicalLanguage);
                setLanguageInput(canonicalLanguage);
              }
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.blur();
            }}
            aria-invalid={!canonicalLanguage}
            spellCheck={false}
          />
          {!canonicalLanguage && (
            <small className="text-red-400">
              Enter a valid BCP-47 language tag.
            </small>
          )}
        </div>
      </SettingsRow>
      <SystemPromptInput
        id="settings-transcription-system-prompt"
        value={systemPrompt}
        onChange={setTranscriptionSystemPrompt}
        rows={5}
      />
    </SettingsSection>
  );
}
