import {
  ChevronDownIcon,
  ChevronRightIcon,
  EyeIcon,
  EyeOffIcon,
  FolderIcon,
  FolderOpenIcon,
  XIcon,
} from "lucide-react";
import React, { useCallback, useEffect, useRef, useState } from "react";

import {
  Layer,
  LayerSelectionCallback,
  LayerThumbnailOptions,
  LayerVisibilityChangeCallback,
  ThumbnailGenerator,
} from "@/utils/layerTree";

interface LayersPanelProps {
  layers: Layer[];
  thumbnailGenerator?: ThumbnailGenerator;
  onVisibilityChange?: LayerVisibilityChangeCallback;
  onLayerSelect?: LayerSelectionCallback;
  collapsed?: boolean;
  onToggleCollapse?: (collapsed: boolean) => void;
  thumbnailSize?: number;
}

/**
 * A panel that displays a tree of layers with thumbnails
 */
const LayersPanel: React.FC<LayersPanelProps> = ({
  layers,
  thumbnailGenerator,
  onVisibilityChange,
  onLayerSelect,
  collapsed = false,
  onToggleCollapse,
  thumbnailSize = 48,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(collapsed);

  // Handle controlled/uncontrolled collapse state
  useEffect(() => {
    setIsCollapsed(collapsed);
  }, [collapsed]);

  // Toggle the collapse state
  const handleToggleCollapse = useCallback(() => {
    const newState = !isCollapsed;
    setIsCollapsed(newState);
    onToggleCollapse?.(newState);
  }, [isCollapsed, onToggleCollapse]);

  return (
    <div
      className={`absolute right-4 bottom-4 flex flex-col overflow-hidden rounded-box border border-base-300 bg-base-100 transition-all duration-300 ${isCollapsed ? "size-12" : "h-[60%] w-64"}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-base-300 bg-base-100 p-2">
        {!isCollapsed && (
          <h3 className="text-sm font-semibold text-content-soft">Layers</h3>
        )}
        <button
          onClick={handleToggleCollapse}
          className="rounded-field p-1 text-content-muted hover:bg-base-300 hover:text-base-content"
          title={isCollapsed ? "Expand" : "Collapse"}
        >
          {isCollapsed ? (
            <ChevronRightIcon className="size-5" />
          ) : (
            <XIcon className="size-5" />
          )}
        </button>
      </div>

      {/* Content - only show when expanded */}
      {!isCollapsed && (
        <div className="flex-1 overflow-y-auto p-1">
          <LayerTree
            layers={layers}
            thumbnailGenerator={thumbnailGenerator}
            thumbnailSize={thumbnailSize}
            onVisibilityChange={onVisibilityChange}
            onLayerSelect={onLayerSelect}
          />
        </div>
      )}
    </div>
  );
};

interface LayerTreeProps {
  layers: Layer[];
  thumbnailGenerator?: ThumbnailGenerator | undefined;
  thumbnailSize?: number;
  onVisibilityChange?: LayerVisibilityChangeCallback | undefined;
  onLayerSelect?: LayerSelectionCallback | undefined;
  level?: number;
}

/**
 * Recursive component for rendering a layer tree
 */
const LayerTree: React.FC<LayerTreeProps> = ({
  layers,
  thumbnailGenerator,
  onVisibilityChange,
  onLayerSelect,
  level = 0,
  thumbnailSize = 48,
}) => {
  if (!layers.length) {
    return (
      <div className="py-2 text-center text-sm text-content-muted">
        No layers available
      </div>
    );
  }

  return (
    <div className="my-1">
      {layers.map((layer) => (
        <LayerItem
          key={layer.id}
          layer={layer}
          thumbnailGenerator={thumbnailGenerator}
          thumbnailSize={thumbnailSize}
          onVisibilityChange={onVisibilityChange}
          onLayerSelect={onLayerSelect}
          level={level}
        />
      ))}
    </div>
  );
};

interface LayerItemProps {
  layer: Layer;
  thumbnailGenerator?: ThumbnailGenerator | undefined;
  thumbnailSize: number;
  onVisibilityChange?: LayerVisibilityChangeCallback | undefined;
  onLayerSelect?: LayerSelectionCallback | undefined;
  level: number;
}

/**
 * Component for rendering a single layer item
 */
const LayerItem: React.FC<LayerItemProps> = ({
  layer,
  thumbnailGenerator,
  thumbnailSize,
  onVisibilityChange,
  onLayerSelect,
  level,
}) => {
  const [isOpen, setIsOpen] = useState(layer.isOpen ?? false);
  const [thumbnail, setThumbnail] = useState<ImageBitmap | null>(null);
  const [isVisible, setIsVisible] = useState(layer.visible);
  const [isInView, setIsInView] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const itemRef = useRef<HTMLDivElement>(null);

  // TODO: Layer visibility falls out of sync when collapsing/expanding panel.

  useEffect(() => {
    if (!canvasRef.current || !thumbnail) return;
    const ctx = canvasRef.current.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(thumbnail, 0, 0);
  }, [thumbnail]);

  useEffect(() => {
    setIsOpen(layer.isOpen ?? false);
    setIsVisible(layer.visible);
  }, [layer.isOpen, layer.visible]);

  const handleToggleExpand = useCallback(() => {
    setIsOpen(!isOpen);
  }, [isOpen]);

  const handleToggleVisibility = useCallback(() => {
    const newVisibility = !isVisible;
    setIsVisible(newVisibility);
    onVisibilityChange?.(layer, newVisibility);
  }, [isVisible, layer, onVisibilityChange]);

  const handleSelect = useCallback(() => {
    onLayerSelect?.(layer);
  }, [layer, onLayerSelect]);

  useEffect(() => {
    if (!thumbnailGenerator || !itemRef.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setIsInView(true);
            observer.disconnect();
          }
        }
      },
      { threshold: 0.1 },
    );

    observer.observe(itemRef.current);

    return () => {
      observer.disconnect();
    };
  }, [thumbnailGenerator]);

  useEffect(() => {
    if (!isInView || !thumbnailGenerator || thumbnail) return;

    const loadThumbnail = async () => {
      try {
        const options: LayerThumbnailOptions = {
          width: thumbnailSize,
          height: thumbnailSize,
        };

        const thumbnail = await thumbnailGenerator(layer, options);
        setThumbnail(thumbnail);
      } catch (err) {
        console.error("Error generating thumbnail:", err);
      }
    };

    loadThumbnail();
  }, [isInView, layer, thumbnail, thumbnailGenerator, thumbnailSize]);

  return (
    <div>
      <div
        ref={itemRef}
        className="flex cursor-pointer items-center rounded-field p-1 hover:bg-base-300"
        style={{ paddingLeft: `${level * 16 + 4}px` }}
        onClick={handleSelect}
      >
        {/* Expand/collapse button for groups */}
        <div className="w-5 shrink-0">
          {layer.isGroup && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleToggleExpand();
              }}
              className="text-content-muted hover:text-base-content"
            >
              {isOpen ? (
                <ChevronDownIcon className="size-4" />
              ) : (
                <ChevronRightIcon className="size-4" />
              )}
            </button>
          )}
        </div>

        {/* Visibility toggle */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleToggleVisibility();
          }}
          className={`mr-2 text-content-muted hover:text-base-content ${!isVisible ? "opacity-50" : ""}`}
        >
          {isVisible ? (
            <EyeIcon className="size-4 cursor-pointer" />
          ) : (
            <EyeOffIcon className="size-4 cursor-pointer" />
          )}
        </button>

        {/* Thumbnail */}
        {!layer.isGroup && thumbnailGenerator ? (
          <div
            className="mr-2 shrink-0 overflow-hidden rounded-field border border-edge bg-base-300"
            style={{
              width: `${thumbnailSize}px`,
              height: `${thumbnailSize}px`,
            }}
          >
            {thumbnail ? (
              <canvas
                ref={canvasRef}
                className="size-full object-contain"
                width={thumbnailSize}
                height={thumbnailSize}
              />
            ) : (
              <div className="flex size-full items-center justify-center">
                <div className="loading size-3 loading-spinner text-content-muted"></div>
              </div>
            )}
          </div>
        ) : isOpen ? (
          <FolderOpenIcon className="mr-2 size-4" />
        ) : (
          <FolderIcon className="mr-2 size-4" />
        )}

        {/* Layer name */}
        <div className="truncate text-sm">{layer.name}</div>
      </div>

      {/* Render children if group is open */}
      {layer.isGroup &&
        isOpen &&
        layer.children &&
        layer.children.length > 0 && (
          <LayerTree
            layers={layer.children}
            thumbnailGenerator={thumbnailGenerator}
            thumbnailSize={thumbnailSize}
            onVisibilityChange={onVisibilityChange}
            onLayerSelect={onLayerSelect}
            level={level + 1}
          />
        )}
    </div>
  );
};

export default LayersPanel;
