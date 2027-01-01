# @micro-image/image

## 0.0.14

### Patch Changes

- 8d9e665: `<Image>` takes a class: `className` in React and Next.js, `class` in Astro, Svelte and Solid, and either in Preact. It goes on the outer element, as it already did in Vue, and works with Astro's scoped styles. It can't change `position`, `width`, `height` or `padding-bottom` there, because inline styles set them to keep the photo's space. Without a class, the HTML is the same as before.
- f45f60d: Add npm keywords for image optimization, AVIF and WebP, and a description for `@micro-image/image`.
- 701f2a7: Wide photos are sharp on 2x screens. When micro-image knows that a photo is wider than 1900px, from the build plugin or from asking the proxy, its `srcset` now also offers 2000 to 3600px every 200px, and 3840px, never wider than the photo. Before, it stopped at 1900px and the browser enlarged that file. Images whose real size is unknown still stop at 1900px.

## 0.0.13

No changes in this release.

## 0.0.12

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

## 0.0.8

## 0.0.7

### Patch Changes

- eee66aa: Start an eager image without `sizes` from the server's HTML.

  `<Image src="./hero.jpg" loading="eager" />` used to render no `srcset` until JavaScript had measured
  its box. The HTML now carries the full `srcset`, with `sizes` set to the window's width, so the
  browser starts the image while it parses the page. If the image is narrower than the window, pass
  `sizes`, or it downloads a file for the full window. An image that the browser renders itself, such as
  one on a page reached by a client-side navigation, still measures its box.

## 0.0.6

### Patch Changes

- 9d1fe26: Work in React server components, and accept a relative `src` without a size.

  The package now starts with `"use client"`. In the Next.js app router, importing it from a server
  component used to stop the build with `createContext is not a function`.

  `<Image src="./hero.jpg" />` now type-checks without `width` and `height`, because a build plugin
  fills them in. If no plugin did, the component throws an error that says what to check. It used to
  render an empty box. A URL or an absolute path still needs both.

## 0.0.5

### Patch Changes

- c7c0bbc: Let imgproxy choose the output format and quality.

  When the caller set no `format` and no `quality`, imgproxy URLs used to end in `.jpg` and carry
  `q:75`. The extension forced JPEG even for a browser that accepts AVIF. imgproxy URLs now carry
  an extension only when `generatorOptions.format` is set, and `q:` only when
  `generatorOptions.quality` is set.

  To get AVIF and WebP, run imgproxy with `IMGPROXY_AUTO_AVIF=true`, `IMGPROXY_AUTO_WEBP=true` and
  `IMGPROXY_FORMAT_QUALITY=avif=50`. Measured on imgproxy 4.0.26 with those settings, a 400px cut
  of a 1600px JPEG photo goes from 9,666 bytes of JPEG to 5,970 bytes of AVIF.

  A deployment without those variables keeps the source format. A JPEG source stays JPEG, now at
  the server's `IMGPROXY_QUALITY` (80 by default) instead of 75: 11,000 bytes instead of 9,666 for
  the same cut. A GIF source stays GIF, which imgproxy cuts to its first frame by default: 15,639
  bytes instead of a 6,851-byte JPEG for a 400px cut of a 19-frame GIF. With the variables set,
  the same cut is 3,713 bytes of AVIF.

  `format: "original"` used to produce a URL ending in `.original`, which imgproxy answers with a 404. It now produces the same URL as no format.

- 52f84f6: Let ipx serve AVIF and WebP, and stop sending it quality 75.

  When the caller set no `format` and no `quality`, ipx URLs carried `quality_75` and no format, so
  ipx served the source format whatever the browser accepted. ipx URLs now carry `format_auto`, and
  `quality_` only when `generatorOptions.quality` is set. ipx picks AVIF, WebP or JPEG from the
  `Accept` header and encodes at sharp's defaults: 50 for AVIF, 80 for WebP and JPEG. No ipx setting
  is needed.

  Measured on ipx 4.1.0, a 400px cut of the docs' landscape photo goes from 16,906 bytes of JPEG to
  8,242 bytes of AVIF, at 1900px from 269,172 to 123,214. The AVIF scores 4–5 SSIMULACRA2 points
  below the JPEG it replaces. A WebP-only browser gets 0.85× today's bytes at the same score at
  400px. A JPEG-only browser gets 1.14–1.18× the bytes at quality 80 instead of 75.

  Responses now vary on `Accept`, so a CDN in front of ipx has to include `Accept` in its cache key.

  A source whose path ends in `.gif` or `.svg` gets no format and keeps its source format, as before:
  `format_auto` would turn an animated GIF into a still and rasterize an SVG. For an animated GIF or
  an SVG served from a URL without that extension, pass `format: "original"`.

  `format: "original"` used to send `format_original`, which ipx answers by rasterizing an SVG source
  to JPEG. It now sends no format, which keeps the source format.

- d30f42a: Skip re-renders that change nothing. A parent or an `ImageCacheProvider` that re-renders with the
  same values no longer rebuilds the URLs of the images below it, even when the options are written
  inline, and a lazy image no longer renders again when it loads. The rendered HTML does not change.
- 047c35c: Build an image's `srcset` from one encoded source instead of encoding it again for each of the 19
  candidates. The URLs and the rendered HTML do not change.

## 0.0.4

### Patch Changes

- 8e514f3: Document the blur range the micro-image proxy accepts.

  The proxy now rounds `blur` to a whole number and clamps it to 1 to 50. It used to accept up to
  1000, and a large radius on a full-size source cost minutes of CPU per request. `<Image>` asks
  for 5, so its output does not change.

  npm always ships `README.md`, so this patch exists to publish the corrected file.

- 8b5828b: Ship `srcset` and `sizes` in the server-rendered HTML wherever the slot is known before layout,
  and measure the container only where it is not.

  Two new optional props, `loading` and `sizes`. Images now load lazily by default.

  - **Lazy images** (the default) render `srcset` with `sizes="auto"`, so the browser picks a
    candidate from the element's laid-out width. Browsers without `auto` read the fallback after
    it: the viewport, capped at `_micro`'s intrinsic width when there is one.
  - **Eager images with `sizes`** render `srcset` and that `sizes` in the first paint. The browser
    starts the fetch from the HTML, with no JavaScript.
  - **Eager images without `sizes`** render no `srcset` until the component has measured the box.
    It then sets `sizes` to the box width, rounded up to 100px, and only ever raises it. A
    `<noscript>` copy carries the viewport fallback for browsers without JavaScript.

  The blurred placeholder is no longer requested for an eager image without `sizes`. When the
  build supplies `_micro.placeholder`, that image paints it inline behind the `<img>`. In every
  other case `src` still carries the blurred URL, and `srcset` overrides it in every current
  browser.

  `srcset` now stops at `_micro.width` when the build supplies it, and at 1900w otherwise. A
  written `width` only sets the aspect ratio, so it no longer caps anything.

- 9ba751e: Generate ipx URLs that ipx actually accepts.

  The `ipx` provider built its modifier list from an object that also carried
  `image: encodeURIComponent(src)`, so every URL led with an `image_https%3A%2F%2F…`
  segment. ipx has no `image` modifier and already takes the source from the path
  segment after the modifiers, so the source was sent twice. ipx skips modifiers it
  has no handler for, so this was dead weight rather than an error: a longer URL and
  a cache key nobody can read. The modifier list now holds only the transforms the
  caller asked for (`width`, `format`, `quality`, `blur`), values encoded so a
  caller-supplied `format` cannot inject a second modifier.

  The source was appended raw while its unnecessary copy was the encoded one —
  exactly backwards. What that costs depends on the ipx version. ipx 2.x and 3.x
  parse the request with `event.path`, which keeps the query string, so a source
  like `photo.jpg?v=1` survived by accident. ipx 4 parses `new URL(url).pathname`,
  which drops it, and fetches the source without its query string — measured on a
  running instance, the proxy returned the wrong upstream image. The source is now
  percent-encoded as a single path segment and survives ipx's `decodeURIComponent`
  intact on every version.

  A request with no transform options now emits ipx's `_` no-op modifier segment
  instead of an empty one, which ipx answers with `400 IPX_MISSING_MODIFIERS`.

  Every URL the `ipx` provider generates changes shape. Verified against running
  ipx 2.1.1, 3.1.1 and 4.0.0-beta.1 instances.

- 5d73a02: Generate imgproxy URLs that imgproxy actually accepts.

  Every URL the imgproxy provider produced was rejected, for two independent
  reasons. The source was encoded with `btoa`, which emits padded standard
  base64, where imgproxy requires unpadded base64url — so `=`, `+` and `/` landed
  in the path, and a `/` split the segment. And the path carried no signature
  segment, so imgproxy read the first processing option as the signature and
  answered 403.

  The source is now unpadded base64url, and the signature position always carries
  the literal `insecure`. Signed URLs are not generated: the key would have to
  ship to the browser to compute the HMAC, so an imgproxy deployment used with
  this provider has to run with no `IMGPROXY_KEY` and no `IMGPROXY_SALT`.

  Characters outside printable ASCII are percent-encoded before the base64.
  imgproxy hands the decoded source straight to its HTTP client, which refuses a
  URL carrying a raw non-ASCII or control character with "Source is unreachable".
  Printable ASCII is left as it was, so an already-escaped source is not escaped
  twice.

  Each processing option is now built from its own arguments, so an argument that
  was not supplied drops out instead of emitting `undefined` — the old
  single-element arrays were correct only because they held exactly one value.

  `el:1` and `ex:1` are no longer emitted. They were hardcoded onto every URL,
  forcing imgproxy to upscale originals smaller than the requested width and to
  pad the result to that size. Both now follow imgproxy's own defaults, so a
  small original stays small instead of being blown up.

  URLs generated for the same props change shape, and any cache keyed on them
  sees a one-time miss.

- 944fdd8: Add an optional `_micro` prop that carries build-time metadata, and export its type as
  `MicroImage`.

  `<Image _micro={{ src, width, height, placeholder }} />` renders without `src`, `width` or
  `height` written. Written props win over `_micro`. `width` and `height` are taken as a pair:
  writing only one of them is ignored, and the aspect ratio comes from `_micro`.

  `IImageProps` changes from an interface to a union type, so that either `src`, `width` and
  `height` or `_micro` satisfies it. Code that extends `IImageProps` in an `interface` no longer
  compiles. Use a type intersection instead.

- b5080a5: Document `avif` as a format the proxy will encode to.

  `?format=avif` now returns an AVIF, so the readme's list of accepted `format` values was
  missing one and the `quality` bullet described a rule that no longer holds on its own.

  npm always ships `README.md`, so this patch exists to publish the corrected file.

- bf832b8: Stop downloading a full-size copy of every image and throwing the bytes away.

  `Image` called `useImage` with a URL carrying no width, which is the largest variant the proxy
  will produce, and then read nothing from it but `error`. Every rendered image paid for that
  download on top of the variant it actually displayed.

  Error detection no longer needs it. The rendered `<img>` now reports its own failure through
  `onError`, so the component observes the request it was already making. The `useImage` hook is
  deleted; it was internal and never exported from the package entry.

  Two defects went with it. The hook's cleanup called `removeEventListener` against handlers
  assigned as `onload` / `onerror` properties, which cannot detach them. Its `loaded` and
  `fetching` return values were computed on every load and read by nobody.

  Failure state is now tracked as the src that failed rather than a boolean, so pointing the
  component at a different image retries instead of rendering nothing forever. A failing
  placeholder now hides the image, where it previously left a broken one on the page.

- 99acec0: Emit the blur radius instead of a boolean, and stop overriding a caller's `quality`.

  `generateUrl` for the `micro-image` provider coerced `blur` with `Boolean()`. That
  discarded the radius, so `blur: 5` and `blur: 40` produced the same URL, and it emitted
  `blur=false` on every URL that never asked for blur. The radius now reaches the proxy, and
  the parameter is absent when unset.

  `<Image>` spread its hardcoded `quality` after `generatorOptions`, so a caller passing
  `quality` had it silently replaced with 75. Caller values now win.

  URLs generated for the same props change shape. Nothing carries `blur=false` any more, and
  `blur` is a number when present.

- ef79d89: Build with tsdown and publish as a dual ESM/CJS package with an `exports` map.

  Both packages moved from tsup to tsdown. The emitted files changed name, so the
  entry points moved with them:

  | field    | before            | after              |
  | -------- | ----------------- | ------------------ |
  | `main`   | `dist/index.js`   | `dist/index.cjs`   |
  | `module` | `dist/index.mjs`  | `dist/index.mjs`   |
  | `types`  | `dist/index.d.ts` | `dist/index.d.mts` |

  Both packages now declare `"type": "module"` and an `exports` map with
  per-condition types (`index.d.mts` for `import`, `index.d.cts` for `require`).
  Deep imports into `dist/` are no longer resolvable — import from the package
  root instead.

  React 18 is no longer supported. `@micro-image/image` moves its `react` /
  `react-dom` peer range from `^18.2.0` to `^19.0.0`, and `@micro-image/utils`,
  which previously declared no peer dependency at all, now requires `react`
  `^19.0.0`. Both are built and tested against React 19.

- 6600119: Stop sending `quality=75` to the micro-image proxy when the caller sets no quality.

  The proxy picks a quality per output format: 75 for JPEG and WebP, 50 for AVIF. `<Image>` always
  sent 75, which overrode the AVIF default, so a browser that negotiated AVIF got a file larger than
  the WebP it would otherwise have received. micro-image URLs now carry `quality`
  only when `generatorOptions` sets one.

  The ipx and imgproxy providers are unchanged: `<Image>` still sends 75 to them.

- f554479: Fix the import path in the readme.

  Both usage examples imported from `@micro-image/react`, which is not a
  published package. The correct specifier is `@micro-image/image`, which the
  readme's own title and install command already used.

  npm always ships `README.md`, so the broken examples were reaching everyone
  who opened the package page. This patch exists to publish the corrected file.

## 0.0.3

### Patch Changes

- Update README
  Refactor image component

## 0.0.2

### Patch Changes

- Add README

## 0.0.1

### Patch Changes

- Initial release
