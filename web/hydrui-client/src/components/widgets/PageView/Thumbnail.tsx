import { HeartIcon, InboxIcon } from "lucide-react";
import React, { useEffect, useState } from "react";

import type { FileMetadata } from "@/api/types";
import { client } from "@/store/apiStore";
import { formatDuration } from "@/utils/format";

import { BlurredPreview } from "./BlurredPreview";

interface ThumbnailProps {
  fileId: number;
  fileData?: FileMetadata | undefined;
  className?: string;
  // Covers the whole tile, instead of fitting in it
  fill?: boolean;
}

const getRatio = (fileData: FileMetadata | undefined) =>
  fileData?.width && fileData.height ? fileData.width / fileData.height : 1;

export const Thumbnail: React.FC<ThumbnailProps> = React.memo(
  ({ fileId, fileData, className, fill = false }: ThumbnailProps) => {
    const thumbnailUrl = client.getThumbnailUrl(fileId);
    const [isLoading, setIsLoading] = useState(true);
    const [hasError, setHasError] = useState(false);
    // The image gets its exact size, so that its corners can be rounded and the
    // badges stay on top of it.
    const [loadedRatio, setLoadedRatio] = useState<number | null>(null);
    const aspectRatio = loadedRatio ?? getRatio(fileData);
    const isLiked = Object.values(fileData?.ratings ?? {}).includes(true);

    const handleLoad = (img: HTMLImageElement) => {
      setIsLoading(false);
      if (img.naturalWidth && img.naturalHeight) {
        setLoadedRatio(img.naturalWidth / img.naturalHeight);
      }
    };

    useEffect(() => {
      setIsLoading(true);
      setHasError(false);
      setLoadedRatio(null);
    }, [fileId]);

    return (
      <div className={className}>
        <div
          className="relative overflow-hidden rounded-thumbnail"
          style={
            fill
              ? { width: "100%", height: "100%" }
              : {
                  width: `${100 * Math.min(1, aspectRatio)}%`,
                  height: `${100 / Math.max(1, aspectRatio)}%`,
                }
          }
        >
          {isLoading && fileData?.blurhash && (
            <BlurredPreview hash={fileData.blurhash} />
          )}
          <img
            src={thumbnailUrl}
            alt={`Thumbnail ${fileId}`}
            className={`relative size-full ${fill ? "object-cover motion-safe:transition-[scale] motion-safe:duration-350 motion-safe:group-hover:scale-104" : "object-contain"}`}
            loading="lazy"
            draggable="false"
            onLoad={(e) => handleLoad(e.currentTarget)}
            onError={() => {
              setIsLoading(false);
              setHasError(true);
            }}
            ref={(img) => {
              if (img && img.complete) {
                handleLoad(img);
              }
            }}
          />

          <div className="absolute right-1 bottom-1 flex max-w-[calc(100%-8px)] gap-1">
            {fileData?.duration ? (
              <span className="flex h-4.5 items-center rounded-[min(var(--radius-field),6px)] bg-[#0a0c10]/78 px-1 text-[11px] leading-none text-white [&_svg]:size-3">
                {formatDuration(Math.ceil(fileData.duration / 1000))}
              </span>
            ) : undefined}
            {isLiked && (
              <span
                className="flex h-4.5 items-center rounded-[min(var(--radius-field),6px)] bg-[#0a0c10]/78 px-1 text-[11px] leading-none text-white [&_svg]:size-3"
                title="Liked"
              >
                <HeartIcon fill="currentColor" className="text-favourite" />
              </span>
            )}
            {fileData?.is_inbox && (
              <span
                className="flex h-4.5 items-center rounded-[min(var(--radius-field),6px)] bg-[#0a0c10]/78 px-1 text-[11px] leading-none text-white [&_svg]:size-3"
                title="In inbox"
              >
                <InboxIcon />
              </span>
            )}
          </div>

          {/* Loading overlay */}
          {isLoading && !fileData?.blurhash && (
            <div className="absolute inset-0 flex items-center justify-center bg-base-content/10">
              <div className="loading size-8 loading-spinner text-content-muted"></div>
            </div>
          )}

          {/* Error overlay */}
          {hasError && (
            <div className="absolute inset-0 flex items-center justify-center bg-red-500/10 text-sm text-red-400">
              <div>Failed to load</div>
            </div>
          )}
        </div>
      </div>
    );
  },
);

Thumbnail.displayName = "Thumbnail";
