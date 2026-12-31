# @micro-image/astro

## 0.0.8

## 0.0.7

### Patch Changes

- 0475452: Give a photo with an EXIF rotation tag the box and the placeholder of the upright picture.

  A phone stores a portrait photo on its side, with a tag that says which way to turn it. The build
  used the stored width and height, so the image got a landscape box. Update the proxy together with
  this version: it now turns these photos upright, where it used to serve them sideways.

## 0.0.6

### Patch Changes

- First release: the Astro integration and its `<Image>`. It starts at 0.0.6 to match `@micro-image/image`.
