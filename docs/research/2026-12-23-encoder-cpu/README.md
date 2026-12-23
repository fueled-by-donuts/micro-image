# How far can the CPU cost of decoding and encoding an image fall?

AVIF encoding costs 3.1× less CPU at the same quality and the same bytes when sharp runs on a libvips rebuilt with `-O3` and the current main branch of libaom. Small variants of a large progressive JPEG cost 1.4–2.9× less, with identical output, when the proxy removes the scans a 1/8 decode ignores. Together they take a 400w AVIF of the docs photo from 226 to 73 ms. SVT-AV1 loses to libaom at every speed tested.

**Measured on.** 2026-12-23, proxy code at `ca3b38a`, Intel i9-13900KS (linux/amd64, WSL2 kernel 6.18), a `node:24-bookworm` container pinned to 4 hardware threads (2 cores), Node 24.24.0, sharp 0.35.3 / libvips 8.18.3 / libaom 3.14.1 / libheif 1.23.1, gcc 12.2. Candidates: libaom 3.15.3, libaom main `16c899b` (2026-12-22), SVT-AV1 4.3.0. Scores come from `ssimulacra2` and `butteraugli_main` in libjxl 0.11.1.

CPU is user plus system time. Each claim about CPU rests on 6 alternated rounds with a fresh process per run, unless it says "sweep".

## Results

| option                                     |         CPU | bytes at matched quality | byte-identical | cost to ship                                   |
| ------------------------------------------ | ----------: | -----------------------: | -------------: | ---------------------------------------------- |
| libaom main, `-O3`, in a rebuilt libvips   | 3.1× (AVIF) |            +0.0% (±0.3%) |             no | a 24 MB library we build; 6.5 min on 4 threads |
| Remove unused scans of a progressive JPEG  |    1.4–2.9× |                        0 |            yes | 290 lines of TypeScript, no build              |
| Same libaom 3.14.1, `-O3` instead of `-Os` | 1.5× (AVIF) |                        0 |            yes | the same rebuilt library                       |
| `-O3` for the other libraries (JPEG, WebP) |  1.02–1.09× |                        0 |            yes | included in the rebuilt library                |

The first row's CPU is the encode alone. The second row's is a whole decode, resize and encode, and applies only when the source is progressive and at least 9× larger than the variant.

### 1. SVT-AV1 against libaom

Ten images at 400w and 1200w (20 references), each encoder swept over seven qualities. Bytes are interpolated at the SSIMULACRA2 score that today's file gets, and CPU at the same point. The CPU column is relative to libaom 3.14.1 at `-O3`, sweep timing.

| encoder               | bytes at equal SSIMULACRA2 | worst image | photos | graphics | bytes at equal butteraugli |   CPU |
| --------------------- | -------------------------: | ----------: | -----: | -------: | -------------------------: | ----: |
| **libaom main, sp 6** |                 **1.000×** |       1.02× | 1.002× |   0.997× |                     1.000× | 2.03× |
| SVT preset 2          |                     0.988× |       1.04× | 0.997× |   0.975× |                     0.965× | 0.18× |
| SVT preset 4          |                     1.032× |       1.13× | 1.024× |   1.043× |                     1.010× | 0.66× |
| SVT preset 5          |                     1.056× |       1.18× | 1.042× |   1.078× |                     1.038× | 1.19× |
| SVT preset 6          |                     1.108× |       1.32× | 1.073× |   1.162× |                     1.090× | 2.38× |
| SVT preset 8          |                     1.274× |       1.68× | 1.134× |   1.516× |                     1.269× | 7.32× |
| libaom main, sp 7     |                     1.080× |       1.38× | 1.056× |   1.115× |                     1.089× | 3.72× |
| libaom main, sp 8     |                     1.142× |       1.53× | 1.085× |   1.234× |                     1.156× | 5.93× |
| libaom main, sp 9     |                     1.308× |       1.90× | 1.139× |   1.658× |                     1.257× | 15.1× |

SVT ran in its still-picture mode with tune IQ, its best tune here (`raw/encoders.txt` has SSIM, PSNR and MS-SSIM). Preset 6 is the only one near libaom main's CPU, and its files are 11% larger. SVT presets 7 and 8 are faster than libaom main at speeds 7 and 8, with files 12% larger. libaom main at speed 9 is faster than SVT presets 9 and 10, with files 6% smaller. Its row covers 19 of the 20 references, because one score fell outside its sweep.

### 2. Rebuilding libaom and the bundle

sharp's prebuilt library compiles libaom, mozjpeg, libwebp, libpng and libtiff with `-Os`. libvips, highway, zlib-ng, libheif and lcms already use `-O3`. AVIF encodes of the 20 references through the real sharp addon:

| libvips                                    | CPU, 20 images | factor | range over rounds | identical files |
| ------------------------------------------ | -------------: | -----: | ----------------: | --------------: |
| sharp's prebuilt                           |       4,408 ms |  1.00× |                 – |               – |
| same versions, `-O3`                       |       2,913 ms |  1.50× |        1.47–1.56× |           20/20 |
| `-O3` and libaom main (`libvips/build.sh`) |       1,407 ms |  3.12× |        3.10–3.20× |            1/20 |

The files from libaom main are not identical. At the proxy's settings (q50, effort 3, 4:2:0) they are equivalent:

|                        | total bytes, 3.14.1 → main | mean SSIMULACRA2 | mean butteraugli |
| ---------------------- | -------------------------: | ---------------: | ---------------: |
| 20 references          |          482,927 → 483,009 |    71.39 → 71.42 |    1.337 → 1.338 |
| 22 held-out references |          547,833 → 547,778 |    66.80 → 66.74 |    1.487 → 1.482 |

At matched SSIMULACRA2 the held-out set needs 1.003× the bytes (worst image 1.03×), and 0.998× at matched butteraugli.

These added nothing on top of `-O3`, measured on the bare encoder:

| build                                                      | factor against `-Os` |
| ---------------------------------------------------------- | -------------------: |
| 3.14.1 `-O3`                                               |                1.62× |
| 3.14.1 `-O3 -march=x86-64-v3`                              |                1.59× |
| … and no run-time CPU detection                            |                1.64× |
| 3.14.1 `-O3`, profile-guided                               |                1.66× |
| 3.15.3 `-O3` (what newer sharp-libvips releases carry)     |                1.58× |
| main `-O3`                                                 |                3.45× |
| main, profile-guided / `x86-64-v3` / clang 14 / clang + v3 |           3.38–3.45× |

libaom spends its time in assembly and intrinsics that already select AVX2 at run time. LTO was not built.

### 3. libaom settings sharp hides

None lowers CPU by more than timing noise without larger files. Twenty-six options were tried one at a time on main (`raw/aom-options.txt`). The closest are:

| option                       | bytes |   CPU |
| ---------------------------- | ----: | ----: |
| `enable-rect-partitions=0`   | +2.3% | 1.36× |
| `use-intra-dct-only=1`       | +2.5% | 1.32× |
| `enable-directional-intra=0` | +4.5% | 1.21× |
| `enable-cdef=0`              | +1.1% | 1.06× |
| `min-partition-size=8`       | +0.4% | 1.13× |

These are sweep timings, where configurations with identical output differ by up to 10%.

Forking libaom's speed features was also tried: 43 single changes (`raw/speed-features.txt`, whose `sf-dirmis` row used a wrong flag value and is excluded) and 12 combinations. The best combination that adds no bytes is 1.13× faster at −0.8% bytes. The next is 1.24× at +0.5%. That does not pay for maintaining a patched encoder.

Threads (row-mt) and tiles are the next section. Loop restoration is already off at speed 5 and above.

### 4. libvips threads

`MALLOC_ARENA_MAX=2` makes sharp use one libvips thread per visible core. Stock library, against 1 thread:

| case                   | threads | CPUs | CPU | latency of a lone request | bytes |
| ---------------------- | ------: | ---: | --: | ------------------------: | ----: |
| 1200w AVIF, docs photo |       4 |    4 | +1% |              591 → 302 ms | +0.5% |
| 1200w AVIF, portrait   |       4 |    4 | +6% |              364 → 158 ms | +0.9% |
| 400w AVIF, docs photo  |       4 |    4 | +2% |              223 → 179 ms | +1.5% |
| 400w AVIF, docs photo  |      12 |    1 | -2% |                      none | +3.3% |
| 1200w JPEG, portrait   |      12 |    1 | +8% |                      none |     0 |
| 1200w WebP, portrait   |      12 |    1 | +8% |                      none |     0 |

- **One CPU:** set `VIPS_CONCURRENCY=1`. More threads cost up to 8% CPU and 3% bytes and buy nothing. It matters most where a container sees more cores than its quota.
- **Many cores:** also `VIPS_CONCURRENCY=1`. The proxy already runs one transform per core, so extra threads help only when the host is idle, and a file's bytes then depend on the machine. With libaom main one thread gives a lone 1200w AVIF in 299 ms, what the stock library needs four threads for. If idle-host latency matters more than stable bytes, 4 threads bring it to 207 ms.

libvips reads `VIPS_CONCURRENCY` itself, so neither choice needs code.

### 5. Decoding

No faster decoder was found for scaled JPEG decoding. The gain is in not decoding data the scale ignores.

At 1/8, each block becomes one pixel computed from its DC coefficient. A progressive file keeps the AC coefficients in separate scans, and libjpeg decodes all of them first. `jpeg-scans.ts` removes the unused ones and adds a few bytes that declare those coefficients zero, without which libjpeg smooths the image. Chroma stored at half resolution is decoded at 2/8 and keeps its scans.

| whole request                 |  stock | scans removed |   CPU | + libaom main |   CPU |
| ----------------------------- | -----: | ------------: | ----: | ------------: | ----: |
| docs photo → 400w AVIF        | 226 ms |        123 ms | 1.82× |         73 ms | 3.10× |
| docs photo → 400w JPEG        | 159 ms |         57 ms | 2.88× |         57 ms | 2.87× |
| docs photo → 400w WebP        | 164 ms |         62 ms | 2.63× |         59 ms | 2.78× |
| foliage (2000 px) → 200w AVIF |  44 ms |         32 ms | 1.37× |         17 ms | 2.61× |
| docs photo → 1200w AVIF       | 605 ms |     no change |     – |        296 ms | 2.04× |
| portrait → 1200w AVIF         | 377 ms |     no change |     – |        160 ms | 2.38× |
| UI screenshot → 1200w AVIF    | 593 ms |     no change |     – |        188 ms | 3.12× |

- **At 1/4 and 1/2** every scan contributes to the output. Skipping the last luma scan anyway saves 23–42% of the decode and resize, and costs between 0 and 1.4 SSIMULACRA2 points after the AVIF encode (`raw/lossy-scans.txt`). Not proposed.
- **PNG decode.** libspng and libpng take the same time on the same zlib-ng (75.4 against 76.0 ms over 20 images).
- **PNG encode.** fpnge takes 18 ms where libpng with sharp's settings takes 723 ms, 40× less, for 5.1% more bytes in total. UI images grow 20–42% (`raw/png.txt`). It is lossless and worth its own decision, since a PNG source stays PNG for a client that accepts neither AVIF nor WebP.
- **WebP encode.** Effort 2 is 2.4× faster than the default 4 for 3.9% more bytes at equal quality. Effort 3 changes nothing measurable.

### 6. Shipping a rebuilt libvips

| route                               | work                                                                                     | consequence                                                                            |
| ----------------------------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| **Preload a drop-in** (implemented) | Build `libvips-cpp.so` with `apps/cache/libvips`, start with `LIBVIPS_PATH`              | sharp's npm install is untouched. The file must be stored somewhere the host can fetch |
| sharp's documented global libvips   | Install the same library with headers, then compile sharp with node-gyp on every install | Needs a compiler and libvips on every machine that installs, CI included               |
| Fork `@img/sharp-libvips-linux-x64` | Publish a package and override it in `package.json`                                      | Cleanest install. A release per sharp upgrade, and per platform                        |
| Own native addon for AVIF           | Write and maintain libheif or libaom bindings                                            | Duplicates the pixel path. No gain over the preload                                    |

The preload works because the replacement has the SONAME that sharp's addon asks for, so the loader never opens the bundled copy. A library built for another sharp version has another SONAME and would load beside it, so the proxy refuses to boot unless exactly the configured file is mapped. The library must be rebuilt when sharp is upgraded.

A build takes 6.5 minutes on 4 threads, plus the Rust toolchain and `cargo-c`, which librsvg needs. The result needs glibc 2.36 because the Dockerfile uses Debian 12. sharp's own needs 2.28.

## Checked and not checked

Checked:

- Every output hash repeated across all rounds, on a CPU with a known instability fault.
- The bench tool drives libheif as libvips does. Compiled with `-Os` it reproduces sharp's file for 20 of 20 references.
- The images, qualities and scoring were fixed before the first encode. The held-out images (6 Kodak, 2 repo fixtures, 3 screenshots) were scored once, for the final candidates only. They were also the training set for the profile-guided builds.
- Scan removal: 1,008 stripped files over 7 sampling layouts, with and without restart markers, decoded to the same pixels as the original (`harness/scanfuzz.cjs`).
- The library from `libvips/build.sh`, built from scratch, passes the proxy's test suite and serves requests through `npm start`.

Not checked:

- **libaom main is unreleased.** It has had no release testing, and it also decodes AVIF input. The proxy relays an `image/avif` upstream without decoding it, but an AVIF mislabelled as JPEG still reaches the decoder. Move the pin to a release tag when one contains these commits.
- `docker build` of the Dockerfile. The same script ran in the same base image, without Docker.
- arm64, musl and other x86 CPUs. The 3.1× comes from one CPU.
- Whether the production host has glibc 2.36, and how many cores it reports.
- AVIF with alpha, beyond the test suite. All references are opaque.
- Corrupt data inside a removed scan goes unnoticed. The original would have failed to decode.
- The host was running other containers. Alternated rounds absorb that, but differences under about 5% are not established.

## Reproduce

The scripts expect a `node:24-bookworm` container with the sources in `/w/src`, the held-out images in `/w/holdsrc` (hashes in `harness/sources.sha256`), this folder's `harness/` in `/w/h`, library checkouts in `/w/src-lib` and sharp 0.35.3 in `/w/sharp`.

```sh
node refs.cjs /w/src /w/refs                              # references
bash build-aom.sh aom-o3 /w/src-lib/aom Release "-O3 -fPIC -march=nehalem"   # one per build
bash mk.sh && bash link.sh aom-o3 aommain                 # libheif, then one encoder per libaom
bash identical.sh aom-os aom-o3                           # byte identity with sharp
python3 sweep.py configs-encoders.tsv && python3 score.py
python3 analyse.py aom314-s6-iq                           # raw/encoders.txt
python3 fixedq.py                                         # raw/fixed-quality.txt
python3 hpairs.py builds.tsv 6 aom-os aom-o3 aommain      # raw/builds.txt
python3 shipped.py shipped.tsv 6 stock= build.sh=/w/lib/libvips-cpp.so.8.18.3
python3 pairs.py e2e.tsv 6 2 cases-e2e.txt variants-e2e.tsv
python3 pairs.py thr.tsv 6 2 cases-thr.txt variants-thr.tsv
```

`libheif-svt-params.patch` lets the bench pass SVT parameters. `sfpatch.py` adds the speed-feature overrides, for the search only. `REFS` and `OUT` select the held-out set.

## Feeds

- `apps/cache/src/jpeg-scans.ts`, on unless `JPEG_DROP_SCANS=0`, and `apps/cache/libvips`, off unless `LIBVIPS_PATH` is set.
- The effort comment in `apps/cache/src/server.ts`: its CPU figures describe sharp's prebuilt library.
