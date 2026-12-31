---
status: accepted
---

# The server looks up a dynamic image's size, and the browser never does

## Context

`<Image src={user.photoUrl} />` has a URL that only exists at runtime, so the build cannot read the
file. `VISION.md` promised such an image "one additional small JSON request" and zero layout shift.

A browser cannot deliver both. It learns the shape after the page is on screen, so the content below
the image moves when the answer arrives. The image would also wait for JavaScript and then for the JSON.

## Decision

**The proxy answers `?meta=1`** on the same `/cache` URL with `{ width, height, placeholder }`: the
shape a `?micro` import has. Width and height are those of the upright picture. A lookup goes through
the same address checks, limits, request sharing and caches as a picture. The proxy keeps the download
for the picture requests that follow.

**Only code that renders on a server asks.** In Astro that is the same `<Image>`. In Next.js it is
`import Image from "@micro-image/next/server"`, an async server component that finds the size and
renders the existing client component. In a browser, `width` and `height` stay required by type.

**The Next.js component has its own path**, because its types differ: it accepts a URL alone. One
import that behaves differently in server and client files would have to accept a URL alone in both,
and fail in one. Outside a server component, the path resolves to an `<Image>` that throws and names
the import to use.

**`withMicroImage` takes `cacheProxyUrl`**, because a server component cannot read
`ImageCacheProvider`. It may be an internal address the browser cannot reach. Left out,
`MICRO_IMAGE_PROXY_URL` is read when the server runs.

**When a lookup fails, the image gets a 4:3 box** and is shown whole inside it (`contain`, unless
`objectFit` is written). The server logs why. Failing covers a dead URL, a blocked origin, a proxy
that is down and no answer within 2 seconds, or 15 in a build (`lookupTimeout`). The page renders, nothing moves, and
the picture still appears if the proxy can serve it by then.

**Next.js caches an answer for one day.** It stores only a 200, so a failed lookup is tried again on
the next request.

**Only micro-image's proxy is asked.** ipx and imgproxy have no such endpoint here. Astro knows its
provider and throws an error that asks for both sizes. Next.js does not know it, so the log line says
it.

## Consequences

- A warm lookup adds 1 to 2 ms to the HTML, and a cold one the time the proxy needs to download the
  photo. Layout shift is 0: `docs/research/2026-12-31-dynamic-image-lookup/`.
- A static Next.js page with a lookup is rendered again once a day. That is how a page built while the
  proxy was down gets its sizes.
- A photo replaced at the same URL keeps its old shape until the caches let go. The proxy already asks
  for a new URL when a photo changes.
- With Next.js `cacheComponents`, a lookup has to be inside `"use cache"` or `<Suspense>`, as any fetch
  there. Outside both, a lookup that fails stops the build, because Next.js does not cache failures.
  Inside `<Suspense>`, the page moves if the fallback has another height than the image.
- The pages router and browser-only apps get nothing new. They can call the endpoint themselves.
- A static Astro page keeps a 4:3 box until the next build. That is why a build waits longer.
- Astro asks the proxy at the address the browser uses. A server that cannot reach it needs an option
  for its own address, which can be added later.
- An SVG, AVIF or TIFF gets the 4:3 box. The proxy relays those without decoding them, whatever their
  content type says, because their decoders have had remote code execution bugs. A lookup answers 415.
- A picture over `MAX_HELD_PIXELS` has a size and no placeholder, and so has a damaged one. The proxy
  keeps such an answer for 60 seconds and never on disk, like a failed conversion. Next.js keeps it for
  its day, which leaves the box right and the placeholder missing.
