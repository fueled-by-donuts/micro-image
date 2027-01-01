# @micro-image/vue

Responsive images for Vue on Vite and for Nuxt, sized to the container they sit in and served by your
own image proxy. You write a relative path. The build reads the file, so there is no width or height
to type, and no import to add.

## Install

```sh
npm install @micro-image/vue
```

```ts
// vite.config.ts
import microImage from "@micro-image/vue/vite";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [microImage({ origin: "https://example.com" }), vue()],
});
```

Then name the proxy once, around the app:

```vue
<script setup>
import { ImageCacheProvider } from "@micro-image/vue";
</script>

<template>
  <ImageCacheProvider cache-proxy-url="https://images.example.com/cache">
    <Page />
  </ImageCacheProvider>
</template>
```

### Nuxt

Nuxt takes the same plugin. Put `ImageCacheProvider` in `app.vue`, around `<NuxtPage />`.

```ts
// nuxt.config.ts
import microImage from "@micro-image/vue/vite";

export default defineNuxtConfig({
  vite: {
    plugins: [microImage({ origin: "https://example.com", devOrigin: "http://localhost:3000" })],
  },
});
```

`nuxt dev` needs `devOrigin`, because Nuxt does not tell Vite the address it listens on.

## Use

```vue
<script setup>
import Image from "@micro-image/vue";
</script>

<template>
  <Image src="./hero.jpg" alt="Sandstone towers at sunset" />
</template>
```

The page reserves a box with the photo's own shape, so nothing moves while it loads. If you render on
the server or prerender, the HTML carries the full `srcset` and `sizes` too, and the image starts
before any JavaScript runs.

## Props

| Prop                | What it does                                                                                                                     |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `src`               | A quoted relative path to an avif, gif, jpg, png, tiff or webp file. A full URL also works, with `width` and `height`.           |
| `alt`               | The alt text. Left out, it is empty, which marks the image as decorative.                                                        |
| `loading`           | `lazy` by default. Pass `eager` for the image above the fold, which also loads before the page's scripts.                        |
| `sizes`             | Needed only for an eager image that is narrower than the window. Without it, the browser picks a file for the full window width. |
| `object-fit`        | `cover`, `contain` or `none` (the default).                                                                                      |
| `generator-options` | `quality`, `format` and `blur` for the proxy.                                                                                    |

`class` and `style` go on the box around the image. Any other attribute or listener, such as
`fetchpriority` or `@load`, goes on the `<img>`. A class can't change `position`, `width`, `height` or
`padding-bottom` on the box, or `width`, `height` and `object-fit` on the `<img>`: inline styles set
them, to keep the photo's space while it loads.

The image fills the width of its parent. To make it narrower, put it in a narrower element.

## Options

| Option      | Default                    | What it does                                                             |
| ----------- | -------------------------- | ------------------------------------------------------------------------ |
| `origin`    | none, and a build needs it | Where the proxy fetches the originals from: your site's URL.             |
| `devOrigin` | the dev server's local URL | The same in dev. Set it in Nuxt, and when the proxy runs in a container. |

The proxy fetches originals over HTTP, so it has to be allowed to reach them. For a local site, start
it with `TRUSTED_ORIGINS=http://localhost:5173`.

## With ipx or imgproxy

Without a `provider`, the images come from the micro-image proxy. For ipx or imgproxy, import the
provider and pass it:

```vue
<script setup>
import { ImageCacheProvider } from "@micro-image/vue";
import { ipx } from "@micro-image/vue/providers";
</script>

<template>
  <ImageCacheProvider :provider="ipx" cache-proxy-url="https://ipx.example.com">
    <slot />
  </ImageCacheProvider>
</template>
```

`@micro-image/vue/providers` also exports `imgproxy`, and `microImage`, the default. Your bundle leaves
out `ipx` and `imgproxy` unless you import them.

## When `src` is not a quoted path

The build rewrites `<Image src="./file.jpg">` in the template of a component with `<script setup>`
that imports `Image` itself. For anything else, such as a bound `:src`, a `v-bind` object, a globally
registered `Image` or the Options API, import the file yourself:

```vue
<script setup>
import Image from "@micro-image/vue";
import hero from "./hero.jpg?micro";
</script>

<template>
  <Image :_micro="hero" alt="Sandstone towers at sunset" />
</template>
```

Needs Vue 3.5 and Vite 7 or 8. Tested with Nuxt 4.7.
