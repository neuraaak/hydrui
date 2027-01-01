import { useLayoutEffect, useRef, useState } from "react";

import { client } from "@/store/apiStore";

// Width of a thumbnail and the space after it, in pixels.
const ITEM_WIDTH = 64;
// Number of thumbnails rendered on each side of the visible ones.
const OVERSCAN = 4;

interface FilmstripProps {
  fileIds: number[];
  index: number;
  onSelect: (index: number) => void;
}

// The files around the open one. Only the visible thumbnails are rendered,
// because a page can hold thousands of files.
function Filmstrip({ fileIds, index, onSelect }: Readonly<FilmstripProps>) {
  const ref = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ left: 0, width: 0 });

  const updateView = () => {
    const strip = ref.current;
    if (strip) setView({ left: strip.scrollLeft, width: strip.clientWidth });
  };

  useLayoutEffect(() => {
    window.addEventListener("resize", updateView);
    return () => window.removeEventListener("resize", updateView);
  }, []);

  // Keeps the open file in the middle.
  useLayoutEffect(() => {
    const strip = ref.current;
    if (!strip) return;
    strip.scrollLeft = (index + 0.5) * ITEM_WIDTH - strip.clientWidth / 2;
    updateView();
  }, [index]);

  const first = Math.max(0, Math.floor(view.left / ITEM_WIDTH) - OVERSCAN);
  const last = Math.ceil((view.left + view.width) / ITEM_WIDTH) + OVERSCAN;

  return (
    <nav
      aria-label="Files on this page"
      className="mx-gutter shrink-0 py-2 [@media(max-height:480px)]:hidden"
    >
      <div
        ref={ref}
        className="[scrollbar-width:none] overflow-x-auto"
        onScroll={updateView}
      >
        <div
          className="relative mx-auto h-16"
          style={{ width: fileIds.length * ITEM_WIDTH }}
        >
          {fileIds.slice(first, last).map((fileId, i) => (
            <button
              key={fileId}
              type="button"
              aria-label={`File ${first + i + 1}`}
              aria-current={first + i === index}
              className="absolute top-1 size-14 overflow-hidden rounded-thumbnail bg-base-300 opacity-55 hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-primary-text aria-current:opacity-100 aria-current:outline-2 aria-current:outline-offset-1 aria-current:outline-primary-edge aria-[current=false]:outline-0"
              style={{ left: (first + i) * ITEM_WIDTH + 4 }}
              onClick={() => onSelect(first + i)}
            >
              <img
                src={client.getThumbnailUrl(fileId)}
                alt=""
                draggable="false"
                className="size-full object-cover"
              />
            </button>
          ))}
        </div>
      </div>
    </nav>
  );
}

export default Filmstrip;
