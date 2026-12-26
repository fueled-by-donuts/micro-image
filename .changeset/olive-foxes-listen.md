---
"@micro-image/image": patch
---

Document `avif` as a format the proxy will encode to.

`?format=avif` now returns an AVIF, so the readme's list of accepted `format` values was
missing one and the `quality` bullet described a rule that no longer holds on its own.

npm always ships `README.md`, so this patch exists to publish the corrected file.
