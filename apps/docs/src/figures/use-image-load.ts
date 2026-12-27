import React from "react";

/**
 * Tells a figure when a photo inside `ref` has loaded, or failed to. A cached photo is
 * done before React starts and its event is gone, so that one is read from the element.
 */
export function useImageLoad(
  ref: React.RefObject<HTMLElement | null>,
  onSettled: (image: HTMLImageElement, loaded: boolean) => void
) {
  const report = React.useEffectEvent(onSettled);

  React.useEffect(() => {
    const box = ref.current;
    if (!box) return;

    for (const image of box.querySelectorAll("img")) {
      // an image with nothing to load yet is `complete` too
      if (image.complete && (image.naturalWidth > 0 || image.currentSrc)) {
        report(image, image.naturalWidth > 0);
      }
    }

    const settle = (event: Event) =>
      report(event.target as HTMLImageElement, event.type === "load");
    // neither event bubbles, so both are caught on the way down
    box.addEventListener("load", settle, true);
    box.addEventListener("error", settle, true);
    return () => {
      box.removeEventListener("load", settle, true);
      box.removeEventListener("error", settle, true);
    };
  }, [ref]);
}
