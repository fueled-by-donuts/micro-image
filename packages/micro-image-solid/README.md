# @micro-image/solid

Responsive images for Solid, sized to the container they sit in and served by your own image proxy.
You write a relative path. The build reads the file, so there is no width or height to type, and no
import to add.

Works with Solid 2 on Vite, and with SolidStart 2, which runs on Solid 1.9.

## Install

```sh
npm install @micro-image/solid
```

Solid 2:

```ts
// vite.config.ts
import microImage from "@micro-image/solid/vite";
import solid from "@solidjs/vite-plugin";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [microImage({ origin: "https://example.com" }), solid()],
});
```

SolidStart:

```ts
// vite.config.ts
import microImage from "@micro-image/solid/vite";
import { solidStart } from "@solidjs/start/config";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [microImage({ origin: "https://example.com" }), solidStart(), nitro()],
});
```

Then name the proxy once, around the app:

```tsx
import { ImageCacheProvider } from "@micro-image/solid";

<ImageCacheProvider cacheProxyUrl="https://images.example.com/cache">
  <App />
</ImageCacheProvider>;
```

## Use

```tsx
import Image from "@micro-image/solid";

export function Hero() {
  return <Image src="./hero.jpg" alt="Sandstone towers at sunset" />;
}
```

The page reserves a box with the photo's own shape, so nothing moves while it loads. If you render on
the server or prerender, the HTML carries the full `srcset` and `sizes` too, and the image starts
before any JavaScript runs.

## Props

| Prop               | What it does                                                                                                                     |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| `src`              | A quoted relative path to an avif, gif, jpg, png or webp file. A full URL also works, with `width` and `height`.                 |
| `alt`              | The alt text. Left out, it is empty, which marks the image as decorative.                                                        |
| `loading`          | `lazy` by default. Pass `eager` for the image above the fold, which also loads before the page's scripts.                        |
| `sizes`            | Needed only for an eager image that is narrower than the window. Without it, the browser picks a file for the full window width. |
| `objectFit`        | `cover`, `contain` or `none` (the default).                                                                                      |
| `class`            | A class for the outer element. See below.                                                                                        |
| `generatorOptions` | `quality`, `format` and `blur` for the proxy.                                                                                    |

The image fills the width of its parent. To make it narrower, put it in a narrower element.

`class` goes on the `<div>` around the `<img>`. It can't change `position`, `width`, `height` or
`padding-bottom` there, or `width`, `height` and `object-fit` on the `<img>`: inline styles set them, to
keep the photo's space while it loads.

## Options

| Option      | Default                    | What it does                                                       |
| ----------- | -------------------------- | ------------------------------------------------------------------ |
| `origin`    | none, and a build needs it | Where the proxy fetches the originals from: your site's URL.       |
| `devOrigin` | the dev server's local URL | The same in `vite dev`. Set it when the proxy runs in a container. |

The proxy fetches originals over HTTP, so it has to be allowed to reach them. For a local site, start
it with `TRUSTED_ORIGINS=http://localhost:5173`.

## With ipx or imgproxy

Without a `provider`, the images come from the micro-image proxy. For ipx or imgproxy, import the
provider and pass it:

```tsx
import { ImageCacheProvider } from "@micro-image/solid";
import { ipx } from "@micro-image/solid/providers";

<ImageCacheProvider provider={ipx} cacheProxyUrl="https://ipx.example.com">
  <App />
</ImageCacheProvider>;
```

`@micro-image/solid/providers` also exports `imgproxy`, and `microImage`, the default. Your bundle leaves
out `ipx` and `imgproxy` unless you import them.

## When `src` is not a quoted path

The build rewrites `<Image src="./file.jpg">` when it can read the path in the source. For anything
else, such as a variable or a spread, import the file yourself. `_micro` can be a signal's value, and
the image follows it:

```tsx
import hero from "./hero.jpg?micro";

<Image _micro={hero} alt="Sandstone towers at sunset" />;
```

Needs Vite 8, and Solid 2 or SolidStart 2 with Solid 1.9.15 or later.
