# @micro-image/next

Responsive images for Next.js, sized to the container they sit in and served by your own image
proxy. You write a relative path. The build reads the file, so there is no width or height to type,
and no import to add.

## Install

```sh
npm install @micro-image/next
```

```ts
// next.config.ts
import { withMicroImage } from "@micro-image/next/plugin";

export default withMicroImage({}, { origin: "https://example.com" });
```

The first argument is your existing config. The plugin works with Turbopack and with
`next build --webpack`.

Then name the proxy once, in the root layout:

```tsx
import { ImageCacheProvider } from "@micro-image/next";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ImageCacheProvider cacheProxyUrl="https://images.example.com/cache">
          {children}
        </ImageCacheProvider>
      </body>
    </html>
  );
}
```

## Use

```tsx
import Image from "@micro-image/next";

export default function Page() {
  return <Image src="./hero.jpg" alt="Sandstone towers at sunset" />;
}
```

It works in server components, client components and the pages router. The server's HTML carries the
full `srcset`, `sizes`, and a box with the photo's own shape, so nothing moves while it loads.

## Props

| Prop               | What it does                                                                                                                              |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `src`              | A quoted relative path to an avif, gif, jpg, png or webp file. A full URL also works, with `width` and `height`. Without them, see below. |
| `alt`              | The alt text. Left out, it is empty, which marks the image as decorative.                                                                 |
| `loading`          | `lazy` by default. Pass `eager` for the image above the fold, which also loads before the page's scripts.                                 |
| `sizes`            | Needed only for an eager image that is narrower than the window. Without it, the browser picks a file for the full window width.          |
| `objectFit`        | `cover`, `contain` or `none` (the default).                                                                                               |
| `className`        | A class for the outer element. See below.                                                                                                 |
| `generatorOptions` | `quality`, `format` and `blur` for the proxy.                                                                                             |

The image fills the width of its parent. To make it narrower, put it in a narrower element.

`className` goes on the `<div>` around the `<img>`. It can't change `position`, `width`, `height` or
`padding-bottom` there, or `width`, `height` and `object-fit` on the `<img>`: inline styles set them, to
keep the photo's space while it loads.

## When the URL is only known at runtime

In a server component, import `<Image>` from `@micro-image/next/server` and leave out the size:

```tsx
import Image from "@micro-image/next/server";

<Image src={user.photoUrl} alt="Ada" />;
```

The server asks the proxy for the photo's size before it sends the HTML, so nothing moves while the
photo loads. Tell the plugin where the proxy is:

```ts
export default withMicroImage(
  {},
  { origin: "https://example.com", cacheProxyUrl: "https://images.example.com/cache" }
);
```

- **Client components and the pages router** need `width` and `height`, and the import from
  `@micro-image/next`. So do the ipx and imgproxy providers, everywhere.
- **The proxy sizes JPEG, PNG, WebP and GIF.** Any other photo, or one it can't fetch, gets a 4:3
  box, and the server logs why. The page waits 2 seconds at most, and a build 15.
- **Next.js keeps a size for a day.** A static page with such a photo is rendered again once a day.
- **With `cacheComponents`**, put the image in `"use cache"` or `<Suspense>`, like any other fetch.

## Options

| Option          | Default                                      | What it does                                                                                                 |
| --------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `origin`        | none, and a build needs it                   | Where the proxy fetches the originals from: your site's URL.                                                 |
| `devOrigin`     | `http://localhost` and the dev server's port | The same in `next dev`. Set it when the proxy runs in a container.                                           |
| `cacheProxyUrl` | `http://localhost:4000/cache` in `next dev`  | The proxy, as your server reaches it. To set it when the server starts, use `MICRO_IMAGE_PROXY_URL` instead. |
| `lookupTimeout` | `2000`, and `15000` in a build               | Milliseconds a page waits for the size of a photo.                                                           |

`basePath` is added to the URL, and `assetPrefix` replaces `origin`, the way Next.js does it for its
own files.

The proxy fetches originals over HTTP, so it has to be allowed to reach them. For a local site, start
it with `TRUSTED_ORIGINS=http://localhost:3000`.

## With ipx or imgproxy

Without a `provider`, the images come from the micro-image proxy. For ipx or imgproxy, import the
provider and pass it:

```tsx
// app/layout.tsx
import { ImageCacheProvider } from "@micro-image/next";
import { ipx } from "@micro-image/next/providers";

<ImageCacheProvider provider={ipx} cacheProxyUrl="https://ipx.example.com">
  {children}
</ImageCacheProvider>;
```

This works in a server component, such as the root layout. A server component can pass a provider,
but it can't call one.

`@micro-image/next/providers` also exports `imgproxy`, and `microImage`, the default. Your bundle leaves
out `ipx` and `imgproxy` unless you import them. Next.js 16.2 and 16.3 with Turbopack are the exception: importing one
provider there ships all three, which adds about 0.2 kB after gzip.

## When `src` is not a quoted path

The build rewrites `<Image src="./file.jpg">` when it can read the path in the source. For anything
else, such as a variable or a spread, import the file yourself:

```tsx
import hero from "./hero.jpg?micro";

<Image _micro={hero} alt="Sandstone towers at sunset" />;
```

Needs Next.js 16.2 or later, and React 19.
