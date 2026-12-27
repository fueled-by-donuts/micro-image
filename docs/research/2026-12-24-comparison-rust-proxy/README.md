# How does micro-image compare now that the Rust proxy ships?

CPU and memory superseded by [2026-12-27-comparison-faster-libraries](../2026-12-27-comparison-faster-libraries/).

For a whole srcset of one photo, the proxy uses 42–49% of imgproxy's CPU. Its AVIF needs 0.93× the bytes of next/image's at the same score (was 0.97×), and the text diagram went from 1.79× to 1.02×. Bytes and load times in the browser did not move, because that benchmark loads cached images.

**Measured on.** 2026-12-24, commit `e09a91a`, Intel i9-13900KS, Docker on WSL2 (Linux 6.18), Node 24.24.0, Chromium 141 (Playwright 1.56.1), imgproxy 4.0.26, Next 16.2.12. The proxy is the container from `apps/cache-rust/Dockerfile`. "Before" is commit `26592ad` with the Node proxy, on the same machine and with the same scripts, on 2026-12-23.

## Results

CPU per image with a new source for every request, three cores, 3 requests in flight, median of 3 rounds:

| Transform                 | Node proxy, before | container | imgproxy |
| ------------------------- | -----------------: | --------: | -------: |
| 1600px JPEG → 400w JPEG   |            11.3 ms |   10.5 ms |   5.0 ms |
| 1600px JPEG → 400w WebP   |            15.0 ms |   13.9 ms |  12.0 ms |
| 1600px JPEG → 400w AVIF   |            42.3 ms |   19.4 ms |  26.8 ms |
| 800px PNG → 400w PNG      |            19.6 ms |   18.4 ms |  19.5 ms |
| 5272px photo → 1200w JPEG |             208 ms |    202 ms |   158 ms |
| 5272px photo → 1200w WebP |             236 ms |    230 ms |   220 ms |
| Peak memory over the run  |          ~1,000 MB |   ~590 MB |  ~390 MB |

CPU per image over 19 widths (100–1900px) of the 5272px photo, median of 5 rounds:

| Format | container | imgproxy | ratio |
| ------ | --------: | -------: | ----: |
| AVIF   |    162 ms |   382 ms | 0.42× |
| WebP   |    101 ms |   214 ms | 0.47× |
| JPEG   |     77 ms |   155 ms | 0.49× |

Quality over 46 cases (10 images, up to five widths), SSIMULACRA2:

| Measure                                         | before | container |
| ----------------------------------------------- | -----: | --------: |
| Bytes to match next/image AVIF, median          |  0.97× |     0.93× |
| Cases where next/image's score is never reached |      3 |         0 |
| Text diagram at 1200px                          |  1.79× |     1.02× |
| Worst case that is reached                      |  1.79× |     1.06× |
| Bytes to match next/image WebP, median          |  0.74× |     0.72× |
| Shipped file scores below next/image AVIF       |     39 |        40 |

`AVIF_CHROMA=4:4:4` for every source gives the same 0.93× median, and 0.80× instead of 0.82× on the 4:2:0 photo at 1200px.

## Checked and not checked

- All 3,404 container encodes returned 200 with `image/avif`, and every decoded file matched its reference's size.
- No browser cell failed or needed a retry. Bytes are within 1 KB of the 2026-12-23 run in every cell.
- The component's code did not change since `26592ad`, so its JavaScript size was not measured again.
- The srcset table has no "before" run of the Node proxy.
- One machine, amd64 only. The arm64 container carries a slower AVIF encoder.

## Reproduce

Paths in the scripts assume the bench image (`harness/Dockerfile`, with this repo in `repo/`) with `harness/` at `/harness` and results in `/out`. The proxy and imgproxy run as containers sharing its network and process namespace.

- **Browser:** the container on port 4100 with `TRUSTED_ORIGINS=http://127.0.0.1:3101`, then `BENCH_PROXY_RUNNING=1 npm run benchmark -w @micro-image/docs`. `runB.sh` does the next/image AVIF row.
- **CPU:** both servers on cores 0, 2 and 4, then `cpu.sh <proxy pid>` and `taskset -c 6 node ladder.mjs`. `run2.sh` labels the micro-image server `node`.
- **Quality:** the container on 4201, and on 4202 with `AVIF_CHROMA=4:4:4`, both with `UPSTREAM_MAX_BYTES=134217728`, then `quality/run.sh`. In its output `ours420` is the shipped setting, `auto`. The sources' hashes are in `../2026-12-23-encoder-cpu/harness/sources.sha256`.

## Feeds

The comparison page, `apps/docs/src/pages/comparison.tsx`. Replaces the numbers measured on `26592ad`.
