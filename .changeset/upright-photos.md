---
"@micro-image/next": patch
"@micro-image/astro": patch
---

Give a photo with an EXIF rotation tag the box and the placeholder of the upright picture.

A phone stores a portrait photo on its side, with a tag that says which way to turn it. The build
used the stored width and height, so the image got a landscape box. Update the proxy together with
this version: it now turns these photos upright, where it used to serve them sideways.
