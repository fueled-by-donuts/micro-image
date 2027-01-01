# cache-rust

`apps/cache` in Rust: the same route, the same environment variables, and the same bytes. It links the libvips that sharp installs, so both servers run one image library.

`parity.mjs` sends 2,608 requests to both servers and compares status, content type, `Cache-Control`, `Vary`, `ETag` and body. All of them match.

## Why it exists

A small variant of a large photo is nearly all decoding. For a 100px JPEG of the 5272px docs photo that is 135 of 137 ms, or about 50 ms once `scans.rs` has removed the JPEG scans the decode ignores. sharp decodes the source again for every variant and has no way to hand the decoded pixels back. This server calls libvips directly, so it keeps them.

A JPEG can be shrunk by 2, 4 or 8 while it is decoded, and every width uses one of those four scales. The 19 widths of a `srcset` therefore need about three decodes.

## Run it

```sh
npm ci                                              # at the repository root, for libvips
npm run native:build --workspace=micro-image-cache-rust
./apps/cache-rust/target/release/micro-image-cache
```

## Change it

A release build takes about 40 s after every edit, because the whole server is optimized as one unit. While you are editing, use the debug build, which takes about 3 s. libvips does the image work in both, and the parity check passes with either.

```sh
npm run native:dev --workspace=micro-image-cache-rust        # target/debug/micro-image-cache
npm run native:dev:test --workspace=micro-image-cache-rust
npm run build --workspace=micro-image-cache                  # the Node proxy parity compares with
npm run native:parity --workspace=micro-image-cache-rust -- target/debug/micro-image-cache
```

Build the release once at the end, and always before measuring speed.

## Deploy it

The container needs nothing beside it and runs on any host. `ghcr.io/fueled-by-donuts/micro-image-cache` is built from `main` for amd64. To build it yourself, from the repository root:

```sh
docker build -f apps/cache-rust/Dockerfile -t micro-image-cache .
docker run -p 4000:4000 -v micro-image-cache:/cache -e CACHE_DIR=/cache \
  -e ALLOWED_IMAGE_ORIGINS=https://example.com micro-image-cache
```

- **It carries a faster libvips.** On amd64 the build compiles `apps/cache/libvips`, whose AVIF encoder uses about a third of the CPU. The first build takes minutes. Later ones reuse Docker's layer cache until `build.sh` changes. An arm64 image carries sharp's own library instead.
- **Its AVIFs are not byte-identical to sharp's.** At equal quality they are the same size: `docs/research/2026-12-23-encoder-cpu/`. JPEG, WebP and PNG bytes do not change. A few GIFs do, by up to 0.05% of their size.
- **The disk cache is off until `CACHE_DIR` is set.** `/cache` is there for it and belongs to the user the server runs as. Mount a volume on it, or the cache goes with the container. After a new image with another libvips, old entries are ignored and make room as the budget fills.
- **Give it about 800 MB**, or lower `CACHE_MAX_BYTES`, `SOURCE_CACHE_MAX_BYTES` and `DECODED_CACHE_MAX_BYTES`. With their defaults and four transforms at once it peaked at 670 to 775 MB under uncached requests, then settled near 450 MB.
- **It encodes each image on one thread** (`VIPS_CONCURRENCY=1`), which costs the least CPU when requests keep the cores busy. On a mostly idle machine with several cores, a higher value answers a lone AVIF request sooner, for up to 8% more CPU and 3% larger AVIFs.
- **Set `ALLOWED_IMAGE_ORIGINS`** to the sites whose images it serves, separated by commas. Without it, the container serves only `TRUSTED_ORIGINS`, and does not start when that is unset too. `*` lets anyone have it transform any public image.
- **Put a reverse proxy in front of it.** It has no rate limit.
- **Set `CLEAR_TOKEN` to replace images under the same url.** `DELETE /cache?image=<url>` with `Authorization: Bearer <token>` then forgets every size of that image. Browsers and CDNs keep their own copies.
- **Set `ACCESS_TOKEN` when only your own server should reach it.** `GET /cache` then needs that token too. Browsers cannot send it, so leave it unset for a proxy that pages use directly.
- **`GET /` answers 200** once the server is up, for a health check.
- **A CDN in front needs `Accept` in its cache key.** The response format depends on it, and `Vary: Accept` says so.

## Settings

Every variable `apps/cache` reads, plus:

| Variable                  | Default             | Meaning                                                                                             |
| ------------------------- | ------------------- | --------------------------------------------------------------------------------------------------- |
| `DECODED_CACHE_MAX_BYTES` | 64 MB               | Memory for decoded pixels. 0 turns it off. The docs photo takes 1, 4 and 16 MB at its three scales. |
| `VIPS_CONCURRENCY`        | the cores available | libvips threads per transform. AVIF bytes depend on it, on both servers. The container sets 1.      |

An image whose decoded pixels are larger than the budget is decoded as it is encoded, as sharp does.

## What differs from `apps/cache`

- It does not read a `.env` file.
- It does not read `LIBVIPS_PATH`. Start it with `LD_PRELOAD` set to that file instead. Nothing then checks that the library was loaded.
- Its disk cache entries are its own. Two servers can share a `CACHE_DIR`, but neither reads the other's files, and each applies `CACHE_DISK_MAX_BYTES` to its own.
- A log line for a failure carries the message and no stack trace.

## How much it saves

CPU per request on an i9-13900KS, median of 5 alternated rounds on three hardware threads. A ladder is the 19 widths of one `srcset`. `node` is `apps/cache` with `VIPS_CONCURRENCY=1`.

| Requests                               |     node | this container |
| -------------------------------------- | -------: | -------------: |
| 100–190px JPEGs of the docs photo      |  53.0 ms |         3.0 ms |
| Ladder of an 800px PNG, AVIF           |  29.5 ms |         9.5 ms |
| Ladder of a progressive portrait, AVIF | 216.8 ms |        72.1 ms |
| Ladder of the docs photo, WebP         | 200.0 ms |       104.7 ms |
| Ladder of the docs photo, AVIF         | 507.4 ms |       166.3 ms |
| Served from memory                     |  0.05 ms |        0.02 ms |

## Changing it

`shim.c` follows sharp's `src/pipeline.cc` step by step. After a sharp upgrade or a change to `compress` in `apps/cache`, run the parity test: it is what shows the two have drifted.
