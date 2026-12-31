"use client";

export { default, ImageCacheProvider, type IImageProps, type MicroImage } from "@micro-image/image";

// The package works in Next.js, but its build plugin is for Vite. The bundler drops this from a
// production build, which is why the first check stands alone. "use client" brings the module to the
// browser when a server component imports it, and `sideEffects` in package.json keeps it from being
// skipped as a plain re-export.
if (process.env.NODE_ENV !== "production") {
  // `version`, because an element with id="next" is also `window.next`.
  const inNext =
    typeof window !== "undefined" &&
    (window as { next?: { version?: unknown } }).next?.version !== undefined;
  // `withMicroImage()` sets the variable, and reads the images of this package too. Next.js replaces
  // the exact text `process.env.MICRO_IMAGE_PLUGIN`. Other browsers may have no `process`, so it is
  // read only in Next.js.
  if (inNext && process.env.MICRO_IMAGE_PLUGIN !== "next") {
    console.warn(
      'micro-image: this Next.js app uses "@micro-image/react", which is for Vite. ' +
        'Use "@micro-image/next" instead: install it, import Image and ImageCacheProvider from it, ' +
        'and wrap your Next.js config in withMicroImage() from "@micro-image/next/plugin". ' +
        "See https://micro-image.sirois.xyz/install#next"
    );
  }
}
