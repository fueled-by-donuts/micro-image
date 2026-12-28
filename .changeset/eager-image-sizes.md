---
"@micro-image/image": patch
"@micro-image/next": patch
---

Start an eager image without `sizes` from the server's HTML.

`<Image src="./hero.jpg" loading="eager" />` used to render no `srcset` until JavaScript had measured
its box. The HTML now carries the full `srcset`, with `sizes` set to the window's width, so the
browser starts the image while it parses the page. If the image is narrower than the window, pass
`sizes`, or it downloads a file for the full window. An image that the browser renders itself, such as
one on a page reached by a client-side navigation, still measures its box.
