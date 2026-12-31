# Is micro-image first in every browser, over HTTP/2, and against hosted services?

Not in 0.0.8. Over HTTP/2 in Chromium, a plain `<img fetchpriority="high">` beats it in 11 of 12
tests. With `fetchpriority="high"` on eager images, micro-image finishes before next/image,
`@unpic/react` and a plain img in 12 of 12 in Chromium and 11 of 12 in Firefox and WebKit. At equal
quality its AVIF files are smaller than imgix's and ImageKit's, and about 5% smaller than
Cloudinary's.

**Measured on.** 2026-12-31, commit `37cc4f8` with and without this change, Intel i9-13900KS, Docker
on WSL2, Node 24, Playwright 1.66.1 (Chromium 161, Firefox 162, WebKit 27.2), Next 16.2.12, Astro
7.5.5, the published amd64 proxy container. Median of 7 loads per cell, 10 Mbps, 40 ms of latency.
Three browsers ran at once, on a machine that was also busy with other work.

## Browsers

Milliseconds until the eager image finished, over HTTP/2, with the right `sizes` in every row.

| Chromium                 | Phone, full width | Laptop, 768px | Laptop, thumbnail | Desktop, grid cell |
| ------------------------ | ----------------: | ------------: | ----------------: | -----------------: |
| micro-image 0.0.8        |               233 |           268 |               149 |                179 |
| micro-image, this change |               137 |           162 |               107 |                112 |
| next/image, AVIF         |               255 |           319 |               185 |                185 |
| Plain img, WebP          |               157 |           234 |               115 |                117 |

How often this change finishes first, out of 12:

| Against          | Chromium | Firefox | WebKit |
| ---------------- | -------: | ------: | -----: |
| next/image, WebP |       12 |      11 |     11 |
| next/image, AVIF |       12 |      11 |     11 |
| Plain img, WebP  |       12 |      11 |     11 |
| `@unpic/react`   |       12 |      11 |     11 |

The change saves 26 to 106 ms in Chromium and up to 58 ms in WebKit. In Firefox it changes nothing:
the two versions are within 7 ms.

**Why it works.** React writes a preload link for an eager image and copies `fetchPriority` to it.
Without it, the browser asks for the photo at a low priority, and the server sends the page's scripts
first. Adding the attribute to the `<img>` alone, by rewriting the HTML, saved nothing, because the
browser follows the link.

**Why the older benchmark missed it.** That benchmark runs over HTTP/1.1, where a server can't
reorder its answers. There, micro-image 0.0.8 is first in 11 of 12 in Chromium. In WebKit it
was not first against next/image in 5 or 6 of 12.

## An image server on its own domain

A browser needs a new connection to a second domain. This run charges two round trips for it (TCP
and TLS 1.3, no DNS). In Chromium, micro-image with this change then takes 82 to 91 ms longer, and
finishes before next/image's AVIF in 7 of 12 and before a plain img on the site's own domain in 2 of 12.

Firefox shows no cost here because both addresses share an IP and a certificate, so it can reuse the
connection. Don't read that row as a result.

## Astro

On a page without JavaScript, micro-image beats Astro's `<Image>` (WebP) in 11 of 12 tests in every
browser. Against Astro's `<Picture>` with AVIF it is a tie: the median difference is 0 to 2 ms.
micro-image is 67 to 75 ms ahead at full width on the laptop, and up to 12 ms behind on small images.
Astro stops at twice the display width, so its phone thumbnail is 480px where the screen can show 720px.

The change adds nothing on this page, because there is no script to get ahead of.

## Vue, Svelte, Solid and Preact

The same attribute in the other four packages, on commit `e85be8b`, in each package's example app
over HTTP/2 in Chromium 161. Median of 15 loads, in ms, until the eager photo finished. The page also
loads a script of 200 KB that has nothing to do with images, as a larger app would.

| Package | Phone, without | Phone, with | Laptop, without | Laptop, with | Desktop, without | Desktop, with |
| ------- | -------------: | ----------: | --------------: | -----------: | ---------------: | ------------: |
| Vue     |            343 |         217 |             394 |          326 |              392 |           325 |
| Svelte  |            322 |         209 |             372 |          304 |              371 |           304 |
| Solid   |            327 |         214 |             376 |          310 |              375 |           310 |
| Preact  |            305 |         190 |             352 |          287 |              353 |           286 |

Without the extra script the change saves 15 ms in Vue on the phone and nothing measurable (2 ms or
less) in the other 11 tests. Those apps have 31 to 74 KB of script, too little to hold the photo back.

The PC was also running other work during the test, so each load without the attribute was paired with
one that had it. The Svelte example has only lazy images, so its first one was made eager for the test.

In Vue on the laptop, some loads fetched the lazy photo further down in a second width, with and
without the change. The cause is not known.

## Hosted services

Each service's own demo photos, at 400, 800 and 1200px, with the automatic settings its docs
recommend. micro-image's bytes are interpolated at the same SSIMULACRA2 score.

| Service    | Tests | micro-image's bytes at the same score, median | micro-image smaller in |
| ---------- | ----: | --------------------------------------------: | ---------------------: |
| Cloudinary |    13 |                                         0.95× |                9 of 13 |
| imgix      |    21 |                                         0.73× |               21 of 21 |
| ImageKit   |    17 |                                         0.88× |               16 of 17 |

In one test, a 400px Cloudinary photo of shoes, micro-image doesn't reach Cloudinary's score at any
quality up to 90. The cause is not known.

## Checked and not checked

- No cell failed in the browser runs.
- The benchmark's server sends urgent answers first, as HTTP/2 allows. A server that ignores
  priorities gives a smaller gain. Which hosts honor them was not tested.
- WebKit is Playwright's Linux build, not Safari on a Mac or an iPhone.
- One photo in the browser tests. The page is a Next.js Pages Router page.
- Delivery speed of the hosted services was not measured. They answer from many cities; one proxy
  answers from one.

## Reproduce

In a `node:24-bookworm` container, with the proxy's container on the same network at port 4100 and
`TRUSTED_ORIGINS=http://127.0.0.1:3101,http://127.0.0.1:3103`, put `harness/` in `/w`. Then run
`setup.sh`, `apps.sh`, `astro.sh` and `node origin.mjs`. Make `/w/app-fix` a built copy of the
repository with this change, and a self-signed `/w/key.pem` and `/w/cert.pem` for 127.0.0.1.

```sh
node browsers.mjs chromium 3200                 # HTTP/1.1, 0.0.8
H2=1 node browsers-fix.mjs chromium 5000        # HTTP/2, both versions
node table.cjs out/final-chromium-h2.json
node hosted.mjs                                 # needs ssimulacra2_rs 0.5.2
SCRIPT_KB=200 node frameworks.mjs apps          # the four example apps; its header says how to build them
```
