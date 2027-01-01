# @micro-image/astro

## 0.0.14

### Patch Changes

- 8d9e665: `<Image>` takes a class: `className` in React and Next.js, `class` in Astro, Svelte and Solid, and either in Preact. It goes on the outer element, as it already did in Vue, and works with Astro's scoped styles. It can't change `position`, `width`, `height` or `padding-bottom` there, because inline styles set them to keep the photo's space. Without a class, the HTML is the same as before.
- f45f60d: Add npm keywords for image optimization, AVIF and WebP, and a description for `@micro-image/image`.
- 701f2a7: Wide photos are sharp on 2x screens. When micro-image knows that a photo is wider than 1900px, from the build plugin or from asking the proxy, its `srcset` now also offers 2000 to 3600px every 200px, and 3840px, never wider than the photo. Before, it stopped at 1900px and the browser enlarged that file. Images whose real size is unknown still stop at 1900px.

## 0.0.13

### Patch Changes

- e45ea16: A Nuxt page no longer downloads the original of every photo on it. Nuxt prefetched the file that only the proxy needs, after the page had loaded. Vite's client manifest no longer lists an original under a script that only reads it through micro-image.

## 0.0.12

### Patch Changes

- aac7adb: Update magic-string to version 1. The rewritten code is the same.

## 0.0.11

## 0.0.10

### Patch Changes

- 83f6263: Ask for an eager image before the page's scripts.

  `loading="eager"` now also sets `fetchpriority="high"`. Over HTTP/2 the server can then send the
  photo first, which finished it 26 to 106 ms sooner in Chromium. Keep `eager` for the image above the
  fold: every eager image on a page gets the same priority.

- ecb28a8: Say which plugin a Next.js app needs, in the error for an image the build did not read. It now names `withMicroImage()` from `@micro-image/next/plugin`.

## 0.0.9

### Patch Changes

- 2a0c3fe: An image whose URL is only known at runtime no longer needs `width` and `height` when a server renders it. The server asks the proxy for them, so the HTML has the right box, `srcset` and `sizes`.

  In Astro, leave them out:

  ```astro
  <Image src={user.photoUrl} alt="…" />
  ```

  In Next.js, use the new server component, and tell the plugin where the proxy is:

  ```tsx
  import Image from "@micro-image/next/server";

  <Image src={user.photoUrl} alt="…" />;
  ```

  ```ts
  export default withMicroImage(
    {},
    { origin, cacheProxyUrl: "https://images.example.com/cache" }
  );
  ```

  This needs a micro-image proxy that answers `?meta`, so update the proxy first. It sizes JPEG, PNG, WebP and GIF, and any other photo gets a 4:3 box. With ipx or imgproxy, and in client components, `width` and `height` stay required.

- 435d2e2: **Breaking:** `provider` takes a function you import, not a name. Providers you don't import stay out
  of your bundle. The exception is Turbopack in Next.js 16.2 and 16.3, where importing one ships all three.

  In React and Next.js, with `@micro-image/next/providers` if you use `@micro-image/next`:

  ```tsx
  // before
  import { ImageCacheProvider } from "@micro-image/image";

  <ImageCacheProvider provider="ipx" cacheProxyUrl="https://ipx.example.com">

  // after
  import { ImageCacheProvider } from "@micro-image/image";
  import { ipx } from "@micro-image/image/providers";

  <ImageCacheProvider provider={ipx} cacheProxyUrl="https://ipx.example.com">
  ```

  In Astro:

  ```js
  // before
  microImage({ provider: "ipx", cacheProxyUrl: "https://ipx.example.com" });

  // after
  import { ipx } from "@micro-image/astro/providers";

  microImage({ provider: ipx, cacheProxyUrl: "https://ipx.example.com" });
  ```

  `"ipx"` becomes `ipx`, `"imgproxy"` becomes `imgproxy`, and `"micro-image"` becomes `microImage`. If you
  pass no `provider`, nothing changes: you still get micro-image. A name now throws an error that says
  what to import.

- 686bd11: Fix two build problems. With a relative `base` or `experimental.renderBuiltUrl` in Vite, an image rendered in the browser now names your `origin`, not the address the page was opened at. A `//` comment on the line before `src` no longer swallows the props after it.
- 36c24dc: Require sharp 0.35.6, which fixes security bugs in how it reads HEIF and SVG files.

## 0.0.8

## 0.0.7

### Patch Changes

- 0475452: Give a photo with an EXIF rotation tag the box and the placeholder of the upright picture.

  A phone stores a portrait photo on its side, with a tag that says which way to turn it. The build
  used the stored width and height, so the image got a landscape box. Update the proxy together with
  this version: it now turns these photos upright, where it used to serve them sideways.

## 0.0.6

### Patch Changes

- First release: the Astro integration and its `<Image>`. It starts at 0.0.6 to match `@micro-image/image`.
