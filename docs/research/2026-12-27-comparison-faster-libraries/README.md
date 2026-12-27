# What do the faster image libraries change in the comparison?

The proxy's CPU falls by 7% to 37% for a whole srcset and by up to 58% for a single image, and every file stays byte-identical. The proxy now uses 31–42% of imgproxy's CPU for a srcset (was 42–49%). Over 12 kinds of source image it uses less CPU than next/image in all 34 conversions, and the least of four servers in 29.

**Measured on.** 2026-12-27, commit `6d40af1`, Intel i9-13900KS, Docker on WSL2 (Linux 6.18), Node 24.24.0, imgproxy 4.0.26, Next.js 16.2.12, ipx 4.1.0. "After" is the container built from `6d40af1`. "Before" is the published container, built from `6ad915f`; the proxy's code and library did not change between that commit and `70f084b`, the one this work starts from.

## Results

All numbers are CPU ms per image, on three cores with 3 requests in flight, median of 5 rounds after a warm-up. The servers take turns, and the order rotates each round. The ranges are in `raw/results.tsv`.

19 widths (100–1900px) of one 5272px photo:

| Format | before | after | imgproxy | after / imgproxy |
| ------ | -----: | ----: | -------: | ---------------: |
| AVIF   |  160.5 | 150.0 |    383.7 |            0.39× |
| WebP   |  100.0 |  88.9 |    211.1 |            0.42× |
| JPEG   |   76.3 |  47.9 |    154.2 |            0.31× |

A new source for every request:

| Transform                 | before | after | imgproxy |
| ------------------------- | -----: | ----: | -------: |
| 1600px JPEG → 400w JPEG   |   10.5 |   8.8 |      5.0 |
| 1600px JPEG → 400w WebP   |   14.0 |  13.5 |     11.9 |
| 1600px JPEG → 400w AVIF   |   19.3 |  18.9 |     26.4 |
| 800px PNG → 400w PNG      |   18.6 |  15.0 |     19.7 |
| 5272px photo → 1200w JPEG |  202.5 | 131.0 |    156.2 |
| 5272px photo → 1200w WebP |  228.7 | 175.8 |    220.0 |

Peak resident memory over that second table was 700 MB before, 706 MB after and 413 MB for imgproxy. After every table it was 700, 714 and 527 MB.

Every kind of image, to 800px wide. Sources are 1600px wide except the camera photo:

| Source                     | Output | before | after |  gain | next/image |    ipx | imgproxy |
| -------------------------- | ------ | -----: | ----: | ----: | ---------: | -----: | -------: |
| Camera photo, 5272px JPEG  | JPEG   |  167.5 | 106.3 | 1.58× |      212.5 |  182.9 |    147.9 |
| Camera photo, 5272px JPEG  | WebP   |  179.6 | 128.8 | 1.39× |      216.3 |  206.7 |    177.9 |
| Camera photo, 5272px JPEG  | AVIF   |  221.1 | 167.8 | 1.32× |      416.7 | 1327.8 |    285.6 |
| Photo, JPEG                | JPEG   |   28.8 |  19.2 | 1.50× |       39.6 |   17.9 |      7.9 |
| Photo, JPEG                | WebP   |   40.8 |  40.4 | 1.01× |       43.8 |   42.5 |     37.1 |
| Photo, JPEG                | AVIF   |   83.3 |  83.3 | 1.00× |      251.1 | 1183.3 |    145.6 |
| iPhone colours (P3), JPEG  | JPEG   |   41.3 |  24.6 | 1.68× |       56.7 |   36.3 |     12.1 |
| iPhone colours (P3), JPEG  | WebP   |   52.1 |  45.0 | 1.16× |       61.3 |   60.8 |     40.8 |
| iPhone colours (P3), JPEG  | AVIF   |   95.6 |  88.9 | 1.08× |      272.2 | 1222.2 |    150.0 |
| Print colours (CMYK), JPEG | JPEG   |  115.0 |  48.3 | 2.38× |      158.8 |  129.6 |     49.6 |
| Print colours (CMYK), JPEG | WebP   |  126.7 |  68.3 | 1.86× |      162.5 |  153.8 |     77.5 |
| Print colours (CMYK), JPEG | AVIF   |  178.9 | 120.0 | 1.49× |      521.1 | 1331.1 |    245.6 |
| Photo, PNG                 | PNG    |   67.9 |  55.4 | 1.23× |      459.2 |  471.7 |     73.3 |
| Photo, PNG                 | WebP   |   55.8 |  51.3 | 1.09× |       66.3 |   62.1 |     56.3 |
| Photo, PNG                 | AVIF   |  110.0 | 105.6 | 1.04× |      280.0 | 1210.0 |    165.6 |
| Screenshot, PNG            | PNG    |   17.5 |  14.2 | 1.23× |       44.6 |   33.3 |     16.7 |
| Screenshot, PNG            | WebP   |   28.8 |  28.3 | 1.02× |       31.7 |   29.6 |     29.6 |
| Screenshot, PNG            | AVIF   |   87.8 |  88.9 | 0.99× |      234.4 |  786.7 |    156.7 |
| Transparent photo, PNG     | PNG    |   82.1 |  61.7 | 1.33× |      937.5 | 1055.4 |     88.3 |
| Transparent photo, PNG     | WebP   |  118.8 | 106.7 | 1.11× |      132.9 |  123.8 |    121.3 |
| Transparent photo, PNG     | AVIF   |  140.0 | 128.9 | 1.09× |      324.4 | 1330.0 |    200.0 |
| 16-bit photo, PNG          | PNG    |  102.1 |  68.3 | 1.49× |      515.0 |  545.4 |     86.3 |
| 16-bit photo, PNG          | WebP   |   88.3 |  62.1 | 1.42× |      101.7 |   90.4 |     70.0 |
| 16-bit photo, PNG          | AVIF   |  142.2 | 116.7 | 1.22× |      311.1 | 1334.4 |    176.7 |
| Photo, WebP                | WebP   |   46.3 |  43.8 | 1.06× |       52.9 |   50.8 |     52.5 |
| Photo, WebP                | AVIF   |  105.6 | 102.2 | 1.03× |      283.3 | 1258.9 |    167.8 |
| Transparent photo, WebP    | WebP   |   91.3 |  89.2 | 1.02× |       99.2 |   96.7 |     98.8 |
| Transparent photo, WebP    | AVIF   |  118.9 | 116.7 | 1.02× |      293.3 | 1257.8 |    183.3 |
| Photo, still GIF           | GIF    |  118.3 |  50.0 | 2.37× |      105.0 |  108.3 |     58.8 |
| Photo, still GIF           | WebP   |   49.6 |  44.6 | 1.11× |       52.9 |   50.8 |     49.2 |
| Photo, still GIF           | AVIF   |  104.4 |  98.9 | 1.06× |      263.3 | 1202.2 |    160.0 |
| Screenshot, still GIF      | GIF    |   58.3 |  28.3 | 2.06× |       52.9 |   45.4 |     26.3 |
| Screenshot, still GIF      | WebP   |   32.9 |  30.4 | 1.08× |       33.3 |   33.3 |     32.5 |
| Screenshot, still GIF      | AVIF   |   91.1 |  88.9 | 1.02× |      238.9 |  788.9 |    163.3 |

## Checked and not checked

- **Same bytes.** The two micro-image containers gave the same file in all 95 conversions compared.
- **Same method as the 2026-12-24 run.** The old container and imgproxy come within 1.5% of that run's CPU in every row of the first two tables, and every file size in them is the same.
- **Control.** With the old container in both seats, the medians of the srcset table differ by 0.6% at most (`raw/control.tsv`). Its first table is noisier, because a compile ran on other cores.
- **Settings differ on purpose.** next/image encodes AVIF at quality 55 with 4:4:4 colour. next/image and ipx reduce a PNG to 256 colours. The file sizes are in the raw output.
- **Not run again:** the browser and quality benchmarks. The first loads images the proxy has cached and the second scores bytes that did not change, so 2026-12-24 still holds.
- One image of each kind, one machine, amd64 only. The arm64 container carries sharp's own library and gains nothing.

## Reproduce

The harness runs on a Linux Docker host, in one container that the servers join.

```sh
docker build -f apps/cache-rust/Dockerfile -t proxy-after .
docker run -d --name bench --cpuset-cpus 0,2,4,6 node:24-bookworm sleep infinity
tar cf - apps/cache/benchmark/fixtures.ts apps/docs/public docs/research/2026-12-27-comparison-faster-libraries \
  | docker exec -i bench sh -c "mkdir /repo && tar xf - -C /repo"
docker exec bench bash /repo/docs/research/2026-12-27-comparison-faster-libraries/harness/setup.sh

join="--network container:bench --pid container:bench --cpuset-cpus 0,2,4"
ours="-e TRUSTED_ORIGINS=http://127.0.0.1:7000 -e ALLOWED_IMAGE_ORIGINS=http://127.0.0.1:7000"
# the container to compare with goes first: bench.mjs takes the older process as "main"
docker run -d $join $ours -e PORT=4000 ghcr.io/fueled-by-donuts/micro-image-cache:6ad915f29a66f455644e4d6652659de094c697c6
docker run -d $join $ours -e PORT=4001 proxy-after
docker run -d $join -e IMGPROXY_ALLOW_LOOPBACK_SOURCE_ADDRESSES=true -e IMGPROXY_QUALITY=75 \
  -e IMGPROXY_FORMAT_QUALITY=avif=50,webp=75,jpeg=75 -e IMGPROXY_AVIF_SPEED=6 \
  -e IMGPROXY_MAX_SRC_RESOLUTION=100 -e IMGPROXY_BIND=127.0.0.1:8080 darthsim/imgproxy:v4.0.26

docker exec bench bash /repo/docs/research/2026-12-27-comparison-faster-libraries/harness/run.sh
docker exec bench cat /out/results.tsv
```

## Feeds

The proxy section of the comparison page, `apps/docs/src/pages/comparison.tsx`.
