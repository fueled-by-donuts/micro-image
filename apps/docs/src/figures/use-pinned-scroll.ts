import React from "react";

/** The `pin` variant in globals.css. */
const query = "(width >= 64rem) and (height >= 44rem) and (prefers-reduced-motion: no-preference)";

function subscribe(onChange: () => void) {
  const list = window.matchMedia?.(query);
  list?.addEventListener("change", onChange);
  return () => list?.removeEventListener("change", onChange);
}

/** Whether the figure stays on screen while the page scrolls. False in the server's HTML. */
export function usePinned(): boolean {
  return React.useSyncExternalStore(
    subscribe,
    () => window.matchMedia?.(query).matches ?? false,
    () => false
  );
}

/** Scrolling left at the end with the photo at its widest, so the reader sees it stop. */
const hold = 160;

/** How far the reader has scrolled through `track`, from 0 to 1, while `figure` is stuck in it. */
export function progressOf(track: HTMLElement, figure: HTMLElement): number {
  const travel = track.offsetHeight - figure.offsetHeight - hold;
  if (travel <= 0) return 0;
  const stuckAt = parseFloat(getComputedStyle(figure).top) || 0;
  return Math.min(1, Math.max(0, (stuckAt - track.getBoundingClientRect().top) / travel));
}

/**
 * The value for a scroll position: `start` at 0, 1 at 1, and in between through the point
 * where the reader last let go of the handle, so scrolling on never makes it jump.
 */
export function valueAt(
  progress: number,
  start: number,
  held: { progress: number; value: number } = { progress: 0, value: start }
): number {
  if (progress === held.progress) return held.value;
  if (progress > held.progress) {
    const rest = (progress - held.progress) / (1 - held.progress);
    return held.value + rest * (1 - held.value);
  }
  return start + (progress / held.progress) * (held.value - start);
}
