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
| `src`              | A quoted relative path to an avif, gif, jpg, png, tiff or webp file. A full URL also works.                                      |
| `alt`              | The alt text. Left out, it is empty, which marks the image as decorative.                                                        |
| `loading`          | `lazy` by default. Pass `eager` for the image above the fold, which also loads before the page's scripts.                        |
| `sizes`            | Needed only for an eager image that is narrower than the window. Without it, the browser picks a file for the full window width. |
| `objectFit`        | `cover`, `contain` or `none` (the default).                                                                                      |
| `class`            | A class for the outer element. See below.                                                                                        |
| `generatorOptions` | `quality`, `format` and `blur` for the proxy.                                                                                    |

The image fills the width of its parent. To make it narrower, put it in a narrower element.

`class` goes on the `<div>` around the `<img>`. It works with the scoped styles of your page. To style the `<img>` from those, write `.photo :global(img)`. It can't change `position`, `width`, `height` or
`padding-bottom` there, or `width`, `height` and `object-fit` on the `<img>`: inline styles set them, to
keep the photo's space while it loads.

## When the URL is only known at runtime

Pass it, without a size:

```astro
<Image src={user.photoUrl} alt="Ada" />
```

Astro asks the proxy for the photo's size before it sends the HTML, or during the build for a static
page. Nothing moves while the photo loads.

The proxy sizes JPEG, PNG, WebP and GIF. Any other photo, or one it can't fetch, gets a 4:3 box, and
the server logs why. The page waits 2 seconds at most, and a build 15. The ipx and imgproxy providers
can't look a size up, so they need `width` and `height`.

## Options

| Option                    | Default                                      | What it does                                                             |
| ------------------------- | -------------------------------------------- | ------------------------------------------------------------------------ |
| `cacheProxyUrl`           | `http://localhost:4000/cache` in `astro dev` | Where the proxy answers. A build needs it.                               |
| `provider`                | `microImage`                                 | `ipx` and `imgproxy` also work. See below.                               |
| `defaultGeneratorOptions` | none                                         | `quality`, `format` and `blur` for every image.                          |
| `origin`                  | your `site`                                  | Where the proxy fetches the originals of a build from.                   |
| `devOrigin`               | `http://localhost` and the dev server's port | The same in `astro dev`. Set it when the proxy runs in a container.      |
| `lookupTimeout`           | `2000`, and `15000` in a build               | Milliseconds a page waits for the size of a photo that has none written. |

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
