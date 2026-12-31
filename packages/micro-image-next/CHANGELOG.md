# @micro-image/next

## 0.0.8

### Patch Changes

- 67c92d9: Build without `origin` when no image needs it, and say so when one does.

  With Turbopack, `withMicroImage(nextConfig)` used to stop every build with "does not have
  serializable options". A site whose images all have full URLs now builds. One with a relative `src`
  gets the message that asks for `origin`, as it already did with webpack.

  - @micro-image/image@0.0.8

## 0.0.7

### Patch Changes

- eee66aa: Start an eager image without `sizes` from the server's HTML.

  `<Image src="./hero.jpg" loading="eager" />` used to render no `srcset` until JavaScript had measured
  its box. The HTML now carries the full `srcset`, with `sizes` set to the window's width, so the
  browser starts the image while it parses the page. If the image is narrower than the window, pass
  `sizes`, or it downloads a file for the full window. An image that the browser renders itself, such as
  one on a page reached by a client-side navigation, still measures its box.

- 0475452: Give a photo with an EXIF rotation tag the box and the placeholder of the upright picture.

  A phone stores a portrait photo on its side, with a tag that says which way to turn it. The build
  used the stored width and height, so the image got a landscape box. Update the proxy together with
  this version: it now turns these photos upright, where it used to serve them sideways.

- Updated dependencies [eee66aa]
  - @micro-image/image@0.0.7

## 0.0.6

### Patch Changes

- First release: `<Image>` and `withMicroImage()` for Next.js, with Turbopack and webpack. It starts at 0.0.6 to match `@micro-image/image`.
