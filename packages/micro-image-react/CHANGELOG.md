# @micro-image/react

## 0.0.14

### Patch Changes

- 8d9e665: `<Image>` takes a class: `className` in React and Next.js, `class` in Astro, Svelte and Solid, and either in Preact. It goes on the outer element, as it already did in Vue, and works with Astro's scoped styles. It can't change `position`, `width`, `height` or `padding-bottom` there, because inline styles set them to keep the photo's space. Without a class, the HTML is the same as before.
- f45f60d: Add npm keywords for image optimization, AVIF and WebP, and a description for `@micro-image/image`.
- 701f2a7: Wide photos are sharp on 2x screens. When micro-image knows that a photo is wider than 1900px, from the build plugin or from asking the proxy, its `srcset` now also offers 2000 to 3600px every 200px, and 3840px, never wider than the photo. Before, it stopped at 1900px and the browser enlarged that file. Images whose real size is unknown still stop at 1900px.
- Updated dependencies [8d9e665]
- Updated dependencies [f45f60d]
- Updated dependencies [701f2a7]
  - @micro-image/image@0.0.14

## 0.0.13

### Patch Changes

- e45ea16: A Nuxt page no longer downloads the original of every photo on it. Nuxt prefetched the file that only the proxy needs, after the page had loaded. Vite's client manifest no longer lists an original under a script that only reads it through micro-image.
- @micro-image/image@0.0.13

## 0.0.12

### Patch Changes

- aac7adb: Update magic-string to version 1. The rewritten code is the same.
  - @micro-image/image@0.0.12

## 0.0.11

### Patch Changes

- @micro-image/image@0.0.11

## 0.0.10

### Patch Changes

- ecb28a8: First release: `<Image>` for React on Vite, and the Vite plugin that reads each photo's size. It starts at the version the other packages are on.

  In a Next.js app, use `@micro-image/next`. If `@micro-image/react` runs in one without `withMicroImage()`, `next dev` logs one warning in the browser console that says so.

- Updated dependencies [83f6263]
- Updated dependencies [ecb28a8]
  - @micro-image/image@0.0.10
