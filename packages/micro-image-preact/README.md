# @micro-image/preact

Responsive images for Preact on Vite, sized to the container they sit in and served by your own image
proxy. You write a relative path. The build reads the file, so there is no width or height to type,
and no import to add.

It is written for Preact, so it needs neither `preact/compat` nor React.

## Install

```sh
npm install @micro-image/preact
```

```ts
// vite.config.ts
import microImage from "@micro-image/preact/vite";
import preact from "@preact/preset-vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [microImage({ origin: "https://example.com" }), preact()],
});
```

Then name the proxy once, around the app:

```tsx
import { ImageCacheProvider } from "@micro-image/preact";

<ImageCacheProvider cacheProxyUrl="https://images.example.com/cache">
  <App />
</ImageCacheProvider>;
```

## Use

```tsx
import Image from "@micro-image/preact";

export function Hero() {
  return <Image src="./hero.jpg" alt="Sandstone towers at sunset" />;
}
```

The page reserves a box with the photo's own shape, so nothing moves while it loads. If you render on
the server or prerender, the HTML carries the full `srcset` and `sizes` too, and the image starts
before any JavaScript runs. `prerender` in `@preact/preset-vite` does that at build time.

Two things undo that for an eager image without `sizes`. Calling `render` instead of `hydrate` on the
prerendered page fetches it a second time. A global `document` on the server, from a package such as
jsdom, makes it wait for JavaScript.

When you write a number in your own `style`, Preact 11 no longer adds `px`: `maxWidth: 480` does
nothing in the browser, and `maxWidth: "480px"` works.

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

`class` goes on the `<div>` around the `<img>`. `className` works too. It can't change `position`, `width`, `height` or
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
import { ImageCacheProvider } from "@micro-image/preact";
import { ipx } from "@micro-image/preact/providers";

<ImageCacheProvider provider={ipx} cacheProxyUrl="https://ipx.example.com">
  <App />
</ImageCacheProvider>;
```

`@micro-image/preact/providers` also exports `imgproxy`, and `microImage`, the default. Your bundle leaves
out `ipx` and `imgproxy` unless you import them.

## When `src` is not a quoted path

The build rewrites `<Image src="./file.jpg">` when it can read the path in the source. For anything
else, such as a variable or a spread, import the file yourself:

```tsx
import hero from "./hero.jpg?micro";

<Image _micro={hero} alt="Sandstone towers at sunset" />;
```

Needs Vite 7 or 8, and Preact 11 or 10.19 and later.
