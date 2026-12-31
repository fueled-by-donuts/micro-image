# @micro-image/astro

Responsive images for Astro, sized to the container they sit in and served by your own image proxy.
You write a relative path. The build reads the file, so there is no width or height to type, and
the page ships no JavaScript.

## Install

```sh
npx astro add @micro-image/astro
```

Then tell it where the site and the proxy are:

```js
// astro.config.mjs
import microImage from "@micro-image/astro";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://example.com",
  integrations: [microImage({ cacheProxyUrl: "https://images.example.com/cache" })],
});
```

## Use

```astro
---
import { Image } from "@micro-image/astro/components";
---

<Image src="../images/hero.jpg" alt="Sandstone towers at sunset" />
```

The HTML carries the full `srcset`, `sizes`, and a box with the photo's own shape, so nothing moves
while it loads.

## Props

| Prop               | What it does                                                                                                                     |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| `src`              | A quoted relative path to an avif, gif, jpg, png, tiff or webp file. A full URL also works, with `width` and `height`.           |
| `alt`              | The alt text. Left out, it is empty, which marks the image as decorative.                                                        |
| `loading`          | `lazy` by default. Pass `eager` for the image above the fold.                                                                    |
| `sizes`            | Needed only for an eager image that is narrower than the window. Without it, the browser picks a file for the full window width. |
| `objectFit`        | `cover`, `contain` or `none` (the default).                                                                                      |
| `generatorOptions` | `quality`, `format` and `blur` for the proxy.                                                                                    |

The image fills the width of its parent. To make it narrower, put it in a narrower element.

## Options

| Option                    | Default                                      | What it does                                                        |
| ------------------------- | -------------------------------------------- | ------------------------------------------------------------------- |
| `cacheProxyUrl`           | `http://localhost:4000/cache` in `astro dev` | Where the proxy answers. A build needs it.                          |
| `provider`                | `microImage`                                 | `ipx` and `imgproxy` also work. See below.                          |
| `defaultGeneratorOptions` | none                                         | `quality`, `format` and `blur` for every image.                     |
| `origin`                  | your `site`                                  | Where the proxy fetches the originals of a build from.              |
| `devOrigin`               | `http://localhost` and the dev server's port | The same in `astro dev`. Set it when the proxy runs in a container. |

For ipx or imgproxy, import the provider and pass it:

```js
// astro.config.mjs
import microImage from "@micro-image/astro";
import { ipx } from "@micro-image/astro/providers";

microImage({ provider: ipx, cacheProxyUrl: "https://ipx.example.com" });
```

The proxy fetches originals over HTTP, so it has to be allowed to reach them. For a local site, start
it with `TRUSTED_ORIGINS=http://localhost:4321`.

## When `src` is not a quoted path

The build rewrites `<Image src="./file.jpg">` when it can read the path in the source. For anything
else, such as a variable or a spread, import the file yourself:

```astro
---
import hero from "../images/hero.jpg?micro";
---

<Image _micro={hero} alt="Sandstone towers at sunset" />
```

Needs Astro 7.
