# @micro-image/react

Responsive images for React on Vite, sized to the container they sit in and served by your own image
proxy. You write a relative path. The build reads the file, so there is no width or height to type,
and no import to add.

For Next.js, use `@micro-image/next`. If this package runs in a Next.js app without `withMicroImage()`,
`next dev` logs a warning in the browser console. A component that a Vite app and a Next.js app share
can import `<Image>` from here, and `withMicroImage()` reads its images too.

## Install

```sh
npm install @micro-image/react
```

```ts
// vite.config.ts
import microImage from "@micro-image/react/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [microImage({ origin: "https://example.com" }), react()],
});
```

In TanStack Start and in React Router's framework mode, add it next to the framework's own plugin:

```ts
// TanStack Start
plugins: [microImage({ origin: "https://example.com" }), tanstackStart(), react()];

// React Router
plugins: [microImage({ origin: "https://example.com" }), reactRouter()];
```

Then name the proxy once, around the app:

```tsx
import { ImageCacheProvider } from "@micro-image/react";

<ImageCacheProvider cacheProxyUrl="https://images.example.com/cache">
  <App />
</ImageCacheProvider>;
```

## Use

```tsx
import Image from "@micro-image/react";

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
| `className`        | A class for the outer element. See below.                                                                                        |
| `generatorOptions` | `quality`, `format` and `blur` for the proxy.                                                                                    |

The image fills the width of its parent. To make it narrower, put it in a narrower element.

`className` goes on the `<div>` around the `<img>`. It can't change `position`, `width`, `height` or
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
import { ImageCacheProvider } from "@micro-image/react";
import { ipx } from "@micro-image/react/providers";

<ImageCacheProvider provider={ipx} cacheProxyUrl="https://ipx.example.com">
  <App />
</ImageCacheProvider>;
```

`@micro-image/react/providers` also exports `imgproxy`, and `microImage`, the default. Your bundle leaves
out `ipx` and `imgproxy` unless you import them.

## When `src` is not a quoted path

The build rewrites `<Image src="./file.jpg">` when it can read the path in the source. For anything
else, such as a variable or a spread, import the file yourself:

```tsx
import hero from "./hero.jpg?micro";

<Image _micro={hero} alt="Sandstone towers at sunset" />;
```

Needs Vite 7 or 8, and React 19. Checked with TanStack Start 1.132 and later, and React Router 7.18 and
later, which may ask for a newer Vite or React themselves.
