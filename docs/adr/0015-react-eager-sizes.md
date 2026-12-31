---
status: accepted
---

# An eager React image ships `sizes` from the viewport when the server renders it

## Context

An eager image starts loading before layout, so nobody knows its container's width yet. Without a
written `sizes`, the React component used to wait. The server's HTML had no `srcset`, and the
request started after hydration, once JavaScript had measured the box. `VISION.md` asks for the
opposite: `srcset` and `sizes` in the first paint, with nothing waiting for JavaScript.

## Decision

In the server's HTML, an eager image without a written `sizes` gets the viewport, capped at the
image's own width, as in Astro (`0014`). React leaves that value alone when it takes over.

An image that the browser renders itself still measures its box. JavaScript is already running
there, and the box can be measured before anything is requested, so the exact width costs no wait.

## Consequences

- The image finishes 1 to 150 ms sooner in the browser benchmark (2026-12-28, i9-13900KS, Chromium,
  10 Mbps, two rounds of 25 cells). It finishes 20 to 450 ms before next/image with
  `sizes="100vw"` in every cell. Before, it finished after next/image in 13 of the 25.
- An image narrower than the viewport downloads more than it needs. The worst cell is a 240px
  thumbnail at 1920px, DPR 1: 117 KB where measuring fetched 5 KB, for the same finish time.
  Passing `sizes` fixes it: 5 KB, and 191 ms sooner.
- A page can fetch one width after a full load and another after a client-side navigation.
- The Vue component does the same, for the same reasons.
