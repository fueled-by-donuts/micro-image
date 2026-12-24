---
status: accepted
---

# The production proxy is the Rust one

`apps/cache` (Node and sharp) and `apps/cache-rust` answer the same requests with the same
bytes when they load the same libvips. `VISION.md` says to replace any part of the stack, the
proxy's language included, when a benchmark shows the replacement is faster. It is.

CPU per request on an i9-13900KS, with both servers on one libvips thread per image:

| Requests                          |     Node | Rust container |
| --------------------------------- | -------: | -------------: |
| 100–190px JPEGs of a 5272px photo |  53.0 ms |         3.0 ms |
| 19 widths of that photo, WebP     | 200.0 ms |       104.7 ms |
| 19 widths of that photo, AVIF     | 507.4 ms |       166.3 ms |
| Served from memory                |  0.05 ms |        0.02 ms |

Two things produce this. The Rust server calls libvips directly, so it keeps a photo's decoded
pixels and reuses them for the next width, which sharp has no way to do. The container also
carries a libvips built with a newer AVIF encoder, and that accounts for most of the AVIF row.
Node can load the same library through `LIBVIPS_PATH`, so that part is not a gain of the
language.

**Decision.** `apps/cache-rust`, as the container its Dockerfile builds, is what production
runs. `apps/cache` stays as the reference the parity test compares it with, and as the
rollback. Whether to delete it is a later decision, once the Rust proxy has served production
traffic.

## Consequences

- A change to what the proxy returns is made in both servers until then. The parity test runs in
  CI on a change to either.
- `shim.c` follows sharp's `src/pipeline.cc` by hand. A sharp upgrade needs a parity run, and
  possibly a change there.
- The AVIF encoder is a pinned, unreleased commit of libaom. Its files decode alike in dav1d,
  libaom and libgav1, but they are not byte-identical to sharp's.
- Only the amd64 image carries that encoder. The arm64 image has never been built.
