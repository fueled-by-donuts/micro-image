import React from "react";
import type { Format } from "./ladder";

/** The width of an element's box in CSS px. Zero until it is on screen. */
export function useElementWidth(ref: React.RefObject<HTMLElement | null>): number {
  const [width, setWidth] = React.useState(0);

  React.useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  return width;
}

function subscribeToResize(onChange: () => void) {
  // zooming fires it too, and zooming changes the density
  window.addEventListener("resize", onChange);
  return () => window.removeEventListener("resize", onChange);
}

/** The reader's own window. Zero in the server's HTML, which has none. */
export function useScreen() {
  const width = React.useSyncExternalStore(
    subscribeToResize,
    () => document.documentElement.clientWidth,
    () => 0
  );
  const density = React.useSyncExternalStore(
    subscribeToResize,
    () => window.devicePixelRatio,
    () => 0
  );
  return { width, density };
}

/** A 2px AVIF. Only a browser that can decode it asks the proxy for AVIF. */
const smallestAvif =
  "data:image/avif;base64,AAAAHGZ0eXBhdmlmAAAAAG1pZjFhdmlmbWlhZgAAANZtZXRhAAAAAAAAACFoZGxyAAAAAAAAAABwaWN0AAAAAAAAAAAAAAAAAAAAACJpbG9jAAAAAERAAAEAAQAAAAAA+gABAAAAAAAAACEAAAAjaWluZgAAAAAAAQAAABVpbmZlAgAAAAABAABhdjAxAAAAAA5waXRtAAAAAAABAAAAVmlwcnAAAAA4aXBjbwAAAAxhdjFDgSACAAAAABRpc3BlAAAAAAAAAAIAAAACAAAAEHBpeGkAAAAAAwgICAAAABZpcG1hAAAAAAAAAAEAAQOBAgMAAAApbWRhdBIACgc4ADaQENBpMhQcQmLk4AAWAACQNY44M7vnRz4hEA==";

/**
 * The format the proxy sends this browser. A page can't read another origin's
 * Content-Type, so this asks the decoder instead.
 */
export function useServedFormat(): Format {
  const [format, setFormat] = React.useState<Format>("avif");

  React.useEffect(() => {
    const probe = new Image();
    probe.onerror = () => setFormat("webp");
    probe.src = smallestAvif;
  }, []);

  return format;
}
