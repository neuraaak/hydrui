import { HeartIcon, InboxIcon } from "lucide-react";
import React, { useEffect, useState } from "react";

import type { FileMetadata } from "@/api/types";
import { client } from "@/store/apiStore";
import { formatDuration } from "@/utils/format";

import "./index.css";

interface ThumbnailProps {
  fileId: number;
  fileData?: FileMetadata | undefined;
  className?: string;
}

export const Thumbnail: React.FC<ThumbnailProps> = React.memo(
  ({ fileId, fileData, className }: ThumbnailProps) => {
    const thumbnailUrl = client.getThumbnailUrl(fileId);
    const [isLoading, setIsLoading] = useState(true);
    const [hasError, setHasError] = useState(false);
    // The image gets its exact size, so that its corners can be rounded and the
    // badges stay on top of it.
    const [aspectRatio, setAspectRatio] = useState(1);
    const isLiked = Object.values(fileData?.ratings ?? {}).includes(true);

    const handleLoad = (img: HTMLImageElement) => {
      setIsLoading(false);
      if (img.naturalWidth && img.naturalHeight) {
        setAspectRatio(img.naturalWidth / img.naturalHeight);
      }
    };

    useEffect(() => {
      setIsLoading(true);
      setHasError(false);
    }, [fileId]);

    return (
      <div className={className}>
        <div
          className="thumbnail-container"
          style={{
            width: `${100 * Math.min(1, aspectRatio)}%`,
            height: `${100 / Math.max(1, aspectRatio)}%`,
          }}
        >
          <img
            src={thumbnailUrl}
            alt={`Thumbnail ${fileId}`}
            className="thumbnail-image"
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

          <div className="thumbnail-badges">
            {fileData?.duration ? (
              <span className="thumbnail-badge">
                {formatDuration(Math.ceil(fileData.duration / 1000))}
              </span>
            ) : undefined}
            {isLiked && (
              <span className="thumbnail-badge" title="Liked">
                <HeartIcon
                  fill="currentColor"
                  className="thumbnail-badge-liked"
                />
              </span>
            )}
            {fileData?.is_inbox && (
              <span className="thumbnail-badge" title="In inbox">
                <InboxIcon />
              </span>
            )}
          </div>

          {/* Loading overlay */}
          {isLoading && (
            <div className="thumbnail-loading">
              <div className="page-loading-spinner"></div>
            </div>
          )}

          {/* Error overlay */}
          {hasError && (
            <div className="thumbnail-error">
              <div>Failed to load</div>
            </div>
          )}
        </div>
      </div>
    );
  },
);

Thumbnail.displayName = "Thumbnail";
