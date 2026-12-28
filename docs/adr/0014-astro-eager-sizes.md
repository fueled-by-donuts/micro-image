---
status: accepted
---

# An eager image in Astro ships `sizes` from the viewport

## Context

An eager image starts loading before layout, so nobody knows its container's width yet. The React
component waits: it renders no `srcset`, measures its box, then asks for the right width.

An Astro page ships no JavaScript, so nothing would ever measure. The image would stay empty.

## Decision

In Astro, an eager image without a written `sizes` gets the viewport, capped at the image's own
width: `(max-width: 2400px) 100vw, 2400px`. The HTML carries the full `srcset`, and the browser
starts the image from it.

A lazy image needs none of this. `sizes="auto"` gives it the exact container width with no script.

## Consequences

- The page stays free of JavaScript, and the hero starts from the preload scanner.
- An image narrower than the viewport downloads more than it needs. In the example, a 960px box in
  a 1280px window takes the 1300px file, where the exact choice is 1000px. Passing `sizes` fixes it.
- The same `<Image loading="eager">` behaves differently in React and in Astro. Shipping a
  measuring script in Astro would make them match, and would put JavaScript on a page that has none.
  Since `0015`, server-rendered React does the same as Astro.
