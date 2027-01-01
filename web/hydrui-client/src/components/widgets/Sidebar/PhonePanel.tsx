import { XIcon } from "lucide-react";
import { useRef, useState } from "react";

import FilePreview from "@/components/widgets/FilePreview/FilePreview";
import TagList from "@/components/widgets/TagList/TagList";
import { usePageStore } from "@/store/pageStore";
import { useUIStateActions, useUIStateStore } from "@/store/uiStateStore";

// Heights in percent of the screen.
const MIN_HEIGHT = 30;
const MAX_HEIGHT = 80;
const KEY_STEP = 10;
// Releasing the handle under this height closes the panel.
const CLOSE_HEIGHT = 20;

const TAB =
  "flex h-full flex-1 items-center justify-center rounded-[max(2px,calc(var(--radius-field)-2px))] text-sm font-medium text-content-muted focus-visible:outline-2 focus-visible:outline-primary-text disabled:opacity-40 aria-pressed:bg-base-300 aria-pressed:text-base-content";

const clampHeight = (height: number) =>
  Math.min(MAX_HEIGHT, Math.max(MIN_HEIGHT, height));

interface PhonePanelProps {
  onClose: () => void;
}

// The side panel of a phone: it slides over the files from the bottom, and
// shows either the tags or the selected file.
function PhonePanel({ onClose }: Readonly<PhonePanelProps>) {
  const { setPhonePanelHeightPercent } = useUIStateActions();
  const savedHeight = useUIStateStore((state) => state.phonePanelHeightPercent);
  const hasFile = usePageStore(
    ({ activePageKey, activeFileByPage }) =>
      !!activePageKey && !!activeFileByPage[activePageKey],
  );
  const [wantsPreview, setWantsPreview] = useState(false);
  const showPreview = wantsPreview && hasFile;
  // Only set while the finger moves the handle.
  const [dragHeight, setDragHeight] = useState<number | null>(null);
  const drag = useRef<{ y: number; height: number } | null>(null);

  const heightAt = (y: number) => {
    if (!drag.current) return savedHeight;
    const moved = ((drag.current.y - y) / window.innerHeight) * 100;
    return Math.min(MAX_HEIGHT, drag.current.height + moved);
  };

  const handlePointerDown = (event: React.PointerEvent) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { y: event.clientY, height: savedHeight };
  };
  const handlePointerMove = (event: React.PointerEvent) => {
    if (drag.current) setDragHeight(heightAt(event.clientY));
  };
  const handlePointerUp = (event: React.PointerEvent) => {
    if (!drag.current) return;
    const height = heightAt(event.clientY);
    drag.current = null;
    setDragHeight(null);
    if (height < CLOSE_HEIGHT) onClose();
    else setPhonePanelHeightPercent(clampHeight(height));
  };
  const handlePointerCancel = () => {
    drag.current = null;
    setDragHeight(null);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    const step = { ArrowUp: KEY_STEP, ArrowDown: -KEY_STEP }[event.key];
    if (step === undefined) return;
    event.preventDefault();
    setPhonePanelHeightPercent(clampHeight(savedHeight + step));
  };

  return (
    <section
      aria-label="Side panel"
      className="fixed inset-x-0 bottom-[calc(57px+max(4px,env(safe-area-inset-bottom)))] z-40 flex flex-col overflow-hidden rounded-t-box border-t border-edge bg-base-200 px-gutter pb-gutter shadow-popup"
      style={{ height: `${dragHeight ?? savedHeight}dvh` }}
    >
      <button
        type="button"
        aria-label="Resize the panel"
        title="Drag to resize, or down to close"
        className="flex h-6 w-full shrink-0 cursor-ns-resize touch-none items-center justify-center focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-text"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onKeyDown={handleKeyDown}
      >
        <span className="h-1 w-10 rounded-full bg-track" />
      </button>
      <div className="mb-2 flex shrink-0 items-center gap-2">
        <fieldset className="flex h-11 min-w-0 flex-1 rounded-field border border-line bg-base-100 p-0.5">
          <legend className="sr-only">Content of the panel</legend>
          <button
            type="button"
            className={TAB}
            aria-pressed={!showPreview}
            onClick={() => setWantsPreview(false)}
          >
            Tags
          </button>
          <button
            type="button"
            className={TAB}
            aria-pressed={showPreview}
            disabled={!hasFile}
            onClick={() => setWantsPreview(true)}
          >
            Preview
          </button>
        </fieldset>
        <button
          type="button"
          className="flex size-11 shrink-0 items-center justify-center rounded-field text-content-soft hover:bg-hover hover:text-base-content [&_svg]:size-5"
          aria-label="Close the panel"
          onClick={onClose}
        >
          <XIcon />
        </button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col">
        {showPreview ? <FilePreview /> : <TagList style={{ height: "100%" }} />}
      </div>
    </section>
  );
}

export default PhonePanel;
