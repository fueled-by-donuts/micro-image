# @micro-image/react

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
