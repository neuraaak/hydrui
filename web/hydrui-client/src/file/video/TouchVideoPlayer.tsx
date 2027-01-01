import { useEffect, useRef, useState } from "react";

import { PlayerChrome } from "./PlayerChrome";

interface TouchVideoPlayerProps {
  fileUrl: string;
  autoPlay: boolean;
  loop: boolean;
  onCanPlay: () => void;
  onError: (error: MediaError | null) => void;
}

async function startPlaying(video: HTMLVideoElement) {
  try {
    await video.play();
  } catch (error) {
    // Without a recent tap, browsers only start a video that has no sound.
    if (!(error instanceof DOMException) || error.name !== "NotAllowedError") {
      return;
    }
    video.muted = true;
    await video.play().catch(() => {});
  }
}

// Plays a video inside of the page, with the controls of the application. The
// native ones would take over the gestures, and go full screen on an iPhone.
export function TouchVideoPlayer({
  fileUrl,
  autoPlay,
  loop,
  onCanPlay,
  onError,
}: Readonly<TouchVideoPlayerProps>) {
  // The same element plays every file: the browser remembers that the user
  // let it play with sound.
  const [video] = useState(() => {
    const element = document.createElement("video");
    element.setAttribute("playsinline", "");
    element.crossOrigin = "anonymous";
    element.preload = "auto";
    element.style.objectFit = "contain";
    return element;
  });
  const callbacks = useRef({ onCanPlay, onError });
  useEffect(() => {
    callbacks.current = { onCanPlay, onError };
  });

  useEffect(() => {
    const handleCanPlay = () => callbacks.current.onCanPlay();
    const handleError = () => callbacks.current.onError(video.error);
    video.addEventListener("canplay", handleCanPlay);
    video.addEventListener("error", handleError);
    return () => {
      video.removeEventListener("canplay", handleCanPlay);
      video.removeEventListener("error", handleError);
    };
  }, [video]);

  useEffect(() => {
    video.loop = loop;
  }, [video, loop]);

  useEffect(() => {
    video.src = fileUrl;
    if (autoPlay) void startPlaying(video);
    return () => {
      // Stops the download too.
      video.pause();
      video.removeAttribute("src");
      video.load();
    };
  }, [video, fileUrl, autoPlay]);

  return <PlayerChrome player={video} />;
}
