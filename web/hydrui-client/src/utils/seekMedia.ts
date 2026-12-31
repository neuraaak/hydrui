export const SEEK_SECONDS = 5;

// Moves the player inside of the container by a number of seconds. Returns
// false if there is nothing to seek, such as an image.
export function seekMedia(
  container: HTMLElement | null,
  seconds: number,
): boolean {
  // ogv.js players are not video elements, but have the same properties.
  const player = container?.querySelector<HTMLVideoElement>("video, ogvjs");
  if (!player || !Number.isFinite(player.duration)) return false;

  player.currentTime = Math.min(
    player.duration,
    Math.max(0, player.currentTime + seconds),
  );
  return true;
}
