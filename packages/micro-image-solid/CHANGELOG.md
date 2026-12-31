# @micro-image/solid

## 0.0.13

### Patch Changes

- e45ea16: A Nuxt page no longer downloads the original of every photo on it. Nuxt prefetched the file that only the proxy needs, after the page had loaded. Vite's client manifest no longer lists an original under a script that only reads it through micro-image.

## 0.0.12

### Patch Changes

- aac7adb: Update magic-string to version 1. The rewritten code is the same.

## 0.0.11

### Patch Changes

- d424ce0: First release: `<Image>` for Solid 2 on Vite and for SolidStart 2, and the Vite plugin that reads each photo's size.
