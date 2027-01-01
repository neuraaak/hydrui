// @ts-expect-error No types for ogv :(
import { OGVLoader, OGVPlayer } from "ogv";
import { useEffect, useState } from "react";

import { PlayerChrome } from "./PlayerChrome";
import { StreamFile } from "./StreamFile";

OGVLoader.base = String(
  new URL("assets/ogv", new URL(import.meta.env.BASE_URL, document.URL)),
);

export interface OGVViewerProps {
  fileUrl: string;
  fileSize: number;
  autoPlay?: boolean;
  loop?: boolean;
}

export default function OGVViewer({
  fileUrl,
  fileSize,
  autoPlay = true,
  loop = true,
}: OGVViewerProps) {
  const [player, setPlayer] = useState<OGVPlayer>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const stream = new StreamFile(fileUrl, fileSize);
    const video = new OGVPlayer({
      stream,
    });
    video.src = fileUrl;
    video.muted = false;
    video.style.width = "100%";
    video.style.height = "100%";
    if (autoPlay) {
      video.play();
    }
    video.addEventListener("ended", () => {
      if (loop) {
        video.currentTime = 0;
        video.play();
      }
    });
    video.addEventListener("error", (event: ErrorEvent) => {
      setError(event.error.message);
    });
    setPlayer(video);
    return () => {
      stream.abort();
      video.stop();
    };
  }, [autoPlay, fileSize, fileUrl, loop]);

  return (
    <div className="relative size-full">
      {/* OGV Player */}
      {player && <PlayerChrome player={player} />}

      {/* Error Overlay */}
      {error && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-base-100/75">
          <div className="rounded-field bg-red-900/20 p-4 text-red-400">
            Error playing video: {error}
          </div>
        </div>
      )}
    </div>
  );
}
