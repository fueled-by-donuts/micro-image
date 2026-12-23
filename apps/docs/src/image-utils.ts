/** How often to look for the dimensions while the image is still downloading. */
const pollMs = 20;

/**
 * Resolves as soon as the browser has decoded the image's header, which holds
 * the dimensions, rather than when the last byte arrives. The download is left
 * running: the page renders the same url next and shares the request.
 */
export function getImageProportions(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.src = url;

    const poll = setInterval(() => {
      if (img.width > 0 && img.height > 0) {
        clearInterval(poll);
        resolve({ width: img.width, height: img.height });
      }
    }, pollMs);

    img.onload = () => {
      clearInterval(poll);
      resolve({ width: img.width, height: img.height });
    };

    img.onerror = () => {
      clearInterval(poll);
      reject();
    };
  });
}
