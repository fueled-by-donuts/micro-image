# @micro-image/svelte

Responsive images for Svelte, sized to the container they sit in and served by your own image proxy.
You write a relative path. The build reads the file, so there is no width or height to type, and no
import to add. It works in SvelteKit, and in Svelte on Vite alone.

## Install

```sh
npm install @micro-image/svelte
```

```js
// vite.config.js
import microImage from "@micro-image/svelte/vite";
import adapter from "@sveltejs/adapter-auto";
import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [microImage({ origin: "https://example.com" }), sveltekit({ adapter: adapter() })],
});
```

Without SvelteKit, the second plugin is `svelte()` from `@sveltejs/vite-plugin-svelte`.

Then name the proxy once, around the app. In SvelteKit that is the root layout:

```svelte
<!-- src/routes/+layout.svelte -->
<script>
  import { ImageCacheProvider } from "@micro-image/svelte";

  const { children } = $props();
</script>

<ImageCacheProvider cacheProxyUrl="https://images.example.com/cache">
  {@render children()}
</ImageCacheProvider>
```

## Use

```svelte
<script>
  import Image from "@micro-image/svelte";
</script>

<Image src="./hero.jpg" alt="Sandstone towers at sunset" />
```

The page reserves a box with the photo's own shape, so nothing moves while it loads. The server's HTML
carries the full `srcset` and `sizes`, and the image starts before any JavaScript runs.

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

`class` goes on the `<div>` around the `<img>`. In the `<style>` of a component, write `:global(.photo)`. It can't change `position`, `width`, `height` or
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

```svelte
<script>
  import { ImageCacheProvider } from "@micro-image/svelte";
  import { ipx } from "@micro-image/svelte/providers";

  let { children } = $props();
</script>

<ImageCacheProvider provider={ipx} cacheProxyUrl="https://ipx.example.com">
  {@render children()}
</ImageCacheProvider>
```

`@micro-image/svelte/providers` also exports `imgproxy`, and `microImage`, the default. Your bundle leaves
out `ipx` and `imgproxy` unless you import them.

## When `src` is not a quoted path

The build rewrites `<Image src="./file.jpg">` when it can read the path in the source. It leaves a file
alone if something else in it, such as an `{#each}` item, has the component's name. For anything else,
such as a variable or a spread, import the file yourself:

```svelte
<script>
  import Image from "@micro-image/svelte";
  import hero from "./hero.jpg?micro";
</script>

<Image _micro={hero} alt="Sandstone towers at sunset" />
```

Needs Svelte 5.20 or later, and Vite 7 or 8. The examples build with SvelteKit 3 and with 2.62.
