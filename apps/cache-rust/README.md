# cache-rust

`apps/cache` in Rust: the same route, the same environment variables, and the same bytes. It links the libvips that sharp installs, so both servers run one image library.

`parity.mjs` sends 1,753 requests to both servers and compares status, content type, `Cache-Control`, `Vary`, `ETag` and body. All of them match.

## Why it exists

A small variant of a large photo is nearly all decoding. For a 100px JPEG of the 5272px docs photo that is 135 of 137 ms, or about 50 ms once `scans.rs` has removed the JPEG scans the decode ignores. sharp decodes the source again for every variant and has no way to hand the decoded pixels back. This server calls libvips directly, so it keeps them.

A JPEG can be shrunk by 2, 4 or 8 while it is decoded, and every width uses one of those four scales. The 19 widths of a `srcset` therefore need about three decodes.

## Run it

```sh
npm ci                                              # at the repository root, for libvips
npm run native:build --workspace=micro-image-cache-rust
./apps/cache-rust/target/release/micro-image-cache
```

Or in a container, from the repository root: `docker build -f apps/cache-rust/Dockerfile .`

## Settings

Every variable `apps/cache` reads, plus:

| Variable                  | Default             | Meaning                                                                                             |
| ------------------------- | ------------------- | --------------------------------------------------------------------------------------------------- |
| `DECODED_CACHE_MAX_BYTES` | 64 MB               | Memory for decoded pixels. 0 turns it off. The docs photo takes 1, 4 and 16 MB at its three scales. |
| `VIPS_CONCURRENCY`        | the cores available | libvips threads per transform. AVIF bytes depend on it, on both servers.                            |

An image whose decoded pixels are larger than the budget is decoded as it is encoded, as sharp does.

## What differs from `apps/cache`

- It does not read a `.env` file.
- It does not read `LIBVIPS_PATH`. Start it with `LD_PRELOAD` set to that file instead. Nothing then checks that the library was loaded.
- Its disk cache entries are its own. Two servers can share a `CACHE_DIR`, but neither reads the other's files, and each applies `CACHE_DISK_MAX_BYTES` to its own.
- A log line for a failure carries the message and no stack trace.

## Changing it

`shim.c` follows sharp's `src/pipeline.cc` step by step. After a sharp upgrade or a change to `compress` in `apps/cache`, run the parity test: it is what shows the two have drifted.
