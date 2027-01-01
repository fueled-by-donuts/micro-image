# How does micro-image compare with the other image tools?

micro-image 0.0.10 is ahead of next/image on a laptop, level with unpic, vite-imagetools and Astro's `<Picture>`, and ahead of openimg on phones. Its proxy sends files as small as ipx's and imagor's, and makes a whole `srcset` with 58 to 93% less CPU than the four servers tested. It has fewer image operations than any of those servers, and three tools make a slightly better AVIF at its size.

**Newer numbers.** Later on 2026-12-31 the proxy's default AVIF quality went from 50 to 56, and the pages on the site were measured again: [`apps/docs/versus/results/`](../../../apps/docs/versus/results). At 56, micro-image's large laptop photo is 107 KB and scores 69.7. It arrives after the one from unpic, vite-imagetools, Astro's `<Picture>`, ipx and imagor, and together with the one from next/image with AVIF. The numbers below are for quality 50.

**Measured on.** 2026-12-31, `23f149d` with [PR #157](https://github.com/fueled-by-donuts/micro-image/pull/157) merged into it. 0.0.10 is the first release with that change. Intel i9-13900KS, Docker on WSL2, Node 24.24.0. Chromium 161, Firefox 162, WebKit 27.2. Tools: Next.js 16.5.3, Astro 7.5.5, `@unpic/react` 1.0.2, vite-imagetools 12.0.2, openimg 1.1.1, ipx 4.1.0, imgproxy 4.0.28, imagor 1.11.1, thumbor 7.8.0. micro-image's proxy is the published container.

## What each tool does well

Weekly npm downloads and GitHub stars are from 2026-12-31. Tools with a page on the site link to it.

### Components and build plugins

| Tool                                                                 |                    Use | What it does well                                                     | Where the photos are made         |
| -------------------------------------------------------------------- | ---------------------: | --------------------------------------------------------------------- | --------------------------------- |
| [next/image](https://micro-image.sirois.xyz/vs/next-image)           | 95.4M (all of Next.js) | Nothing to run, blurred previews, loaders for image services          | In the Next.js server, on request |
| [astro:assets](https://micro-image.sirois.xyz/vs/astro-assets)       |   14.8M (all of Astro) | No JavaScript, no server for a static site                            | In the build                      |
| [@unpic/react](https://micro-image.sirois.xyz/vs/unpic)              |                  4.35M | Knows the URLs of most image services, a component for ten frameworks | In the service you have           |
| @nuxt/image                                                          |                   701K | Nuxt's own, with ipx inside and providers for services                | ipx or a service                  |
| [vite-imagetools](https://micro-image.sirois.xyz/vs/vite-imagetools) |                   435K | Any framework on Vite, full control of the markup                     | In the build                      |
| react-lazy-load-image-component                                      |                   347K | Lazy loading only, no resizing                                        | Not made                          |
| lazysizes                                                            |                   237K | Lazy loading only, no resizing                                        | Not made                          |
| @sveltejs/enhanced-img                                               |                   122K | Svelte's own, built on vite-imagetools                                | In the build                      |
| next-cloudinary                                                      |                   102K | Cloudinary's edits as props                                           | Cloudinary                        |
| gatsby-plugin-image                                                  |                    80K | Gatsby's own                                                          | In the build                      |
| @11ty/eleventy-img                                                   |                    55K | Any static site, disk cache                                           | In the build                      |
| next-image-export-optimizer                                          |                  16.7K | next/image for a static export                                        | In the build                      |
| @responsive-image/core                                               |                   9.2K | Several frameworks and bundlers, local files and services             | In the build or a service         |
| [openimg](https://micro-image.sirois.xyz/vs/openimg)                 |                   6.6K | Component, server handler and Vite plugin in one package              | In your Node or Bun server        |
| @micro-image/image                                                   |                   0.6K | Picks a file for the box, a file every 100px, caches                  | In our proxy                      |

### Image servers

| Server                                                 |  Stars | What it does well                                                                     | Cache of results                      |
| ------------------------------------------------------ | -----: | ------------------------------------------------------------------------------------- | ------------------------------------- |
| [imgproxy](https://micro-image.sirois.xyz/vs/imgproxy) | 11,277 | Low memory, signed URLs, many formats, a paid version with object detection and video | Paid version only                     |
| [thumbor](https://micro-image.sirois.xyz/vs/thumbor)   | 10,537 | Crops around faces and subjects, Python plugins                                       | Off by default                        |
| imaginary                                              |  6,093 | A simple HTTP API over libvips                                                        | Not checked                           |
| [imagor](https://micro-image.sirois.xyz/vs/imagor)     |  4,094 | thumbor's URLs in Go, S3 and Google Cloud Storage, many filters                       | Off by default                        |
| imageproxy                                             |  3,993 | A small Go proxy                                                                      | Not checked                           |
| weserv                                                 |  2,885 | A free public service, and its source                                                 | Not checked                           |
| [ipx](https://micro-image.sirois.xyz/vs/ipx)           |  2,466 | Runs inside a Node server                                                             | None                                  |
| micro-image                                            |      5 | Reuses the decoded photo for its other widths                                         | On, in memory. On disk with a setting |

## Results

### Load time

Milliseconds from the page request until the large photo has arrived. Median of 9 loads, over HTTP/2 at 10 Mbps with 40 ms of latency. The page has one 768px photo and three small ones, and every tool that takes `sizes` got the right one. The ranges, sizes and scores are in `apps/docs/versus/results/`.

| Page                            | Chromium phone | Chromium laptop | Chromium desktop | Firefox phone | Firefox laptop | Firefox desktop | WebKit phone | WebKit laptop | WebKit desktop |
| ------------------------------- | -------------: | --------------: | ---------------: | ------------: | -------------: | --------------: | -----------: | ------------: | -------------: |
| micro-image in Next.js          |            121 |             156 |              105 |           241 |            279 |             172 |          227 |           298 |            175 |
| next/image, AVIF                |            118 |             174 |              106 |           210 |            300 |             182 |          217 |           335 |            173 |
| next/image                      |            138 |             231 |              118 |           259 |            354 |             216 |          278 |           417 |            214 |
| micro-image in Astro            |            122 |             156 |              104 |           138 |            169 |             130 |          152 |           189 |            123 |
| Astro `<Picture>`, AVIF         |            123 |             153 |              104 |           138 |            167 |             122 |          159 |           188 |            121 |
| Astro `<Image>`                 |            153 |             206 |              119 |           169 |            222 |             141 |          213 |           262 |            144 |
| micro-image in Vite and React   |            161 |             216 |              128 |           178 |            224 |             151 |          183 |           243 |            143 |
| @unpic/react on ipx             |            165 |             218 |              129 |           175 |            230 |             149 |          194 |           248 |            139 |
| vite-imagetools                 |            178 |             217 |              130 |           188 |            229 |             143 |          210 |           248 |            146 |
| openimg, twice the box          |            207 |             208 |              206 |           215 |            220 |             220 |          272 |           272 |            273 |
| openimg, as documented          |            785 |             785 |              784 |           799 |            793 |             804 |         1419 |          1416 |           1419 |
| micro-image's proxy, plain HTML |            128 |             155 |              104 |           148 |            169 |             122 |          169 |           188 |            120 |
| ipx, plain HTML                 |            130 |             157 |              105 |           146 |            170 |             125 |          167 |           194 |            123 |
| imagor, plain HTML              |            133 |             163 |              108 |           147 |            179 |             132 |          170 |           199 |            126 |
| imgproxy, plain HTML            |            152 |             202 |              118 |           167 |            214 |             132 |          206 |           253 |            138 |
| thumbor, plain HTML             |            168 |             218 |              124 |           185 |            235 |             140 |          229 |           276 |            148 |

Read it by group: the pages of one group have the same framework, and those of two groups don't.

- **next/image.** micro-image leads on the laptop by 18 ms over AVIF and 75 ms over the default WebP in Chromium. On the phone next/image with AVIF leads by 3 ms in Chromium, 31 ms in Firefox and 10 ms in WebKit.
- **unpic, vite-imagetools, `<Picture>`.** The difference is within a few milliseconds on the laptop and desktop. On the phone micro-image leads vite-imagetools by 10 to 27 ms, because it has more widths than the five we listed for vite-imagetools.
- **openimg.** Its docs ask for the photo's own width. With a 5272px original, that makes every screen here download the 5272px file. Given twice the box's width instead, it is level on the laptop.
- **Servers.** ipx is level with ours. imagor is a few milliseconds behind. imgproxy and thumbor send larger, better files with their defaults.

### Quality

The large photo on the laptop, against a lossless resize of the original at the same width. Higher is closer to it.

| Tool                    |     File |  Width | Score |
| ----------------------- | -------: | -----: | ----: |
| micro-image             |  83.9 KB | 1600px |  65.1 |
| next/image, AVIF        | 106.5 KB | 1920px |  61.9 |
| next/image              | 174.7 KB | 1920px |  63.2 |
| Astro `<Picture>`, AVIF |  80.4 KB | 1536px |  67.3 |
| Astro `<Image>`         |   146 KB | 1536px |  68.6 |
| vite-imagetools         |  86.2 KB | 1600px |  67.4 |
| openimg, twice the box  |  74.5 KB | 1536px |  62.1 |
| openimg, as documented  | 778.5 KB | 5272px |  53.7 |
| imagor, plain HTML      |  91.7 KB | 1600px |  63.4 |
| imgproxy, plain HTML    | 140.7 KB | 1600px |  72.9 |
| thumbor, plain HTML     | 160.9 KB | 1600px |    69 |

ipx, vite-imagetools and `<Picture>` all encode with sharp's defaults (0.35.6, and 0.34.5 for vite-imagetools). Their files are 2.3 points better than ours for 3% more bytes at 1600px. That is one photo, but it is worth a look at our encoder settings.

### CPU to make the photos

CPU as a multiple of micro-image's. Photos no server had seen, on the same three cores, 3 requests at a time, quality 50 for AVIF and 75 for WebP and JPEG, AVIF speed 6 where it can be set. Median of 5 rounds, with the servers taking turns.

| Job                                 | imgproxy |   ipx | imagor | thumbor |
| ----------------------------------- | -------: | ----: | -----: | ------: |
| 19 widths of one 5272px photo, AVIF |     2.4× | 14.4× |   2.5× |    3.3× |
| 19 widths of one 5272px photo, WebP |     2.4× |  3.1× |   2.5× |    3.1× |
| 19 widths of one 5272px photo, JPEG |     3.2× |  4.5× |   3.3× |    4.4× |
| 5272px photo to 1200px, AVIF        |     1.6× | 10.6× |   1.7× |    2.8× |
| 5272px photo to 1200px, WebP        |     1.2× |  1.7× |   1.2× |    2.1× |
| 5272px photo to 1200px, JPEG        |     1.2× |  1.8× |   1.3× |    2.6× |
| 1600px photo to 400px, AVIF         |     1.7× | 10.5× |   1.6× |    2.5× |
| 1600px photo to 400px, WebP         |     1.0× |  1.0× |   0.9× |    1.5× |
| 1600px photo to 400px, JPEG         |     0.9× |  0.9× |   0.8× |    1.6× |

Peak memory was 443 MB for micro-image, 584 MB for imgproxy, 1,334 MB for ipx, 562 MB for imagor and 229 MB for thumbor. The 2026-12-27 run, with 12 kinds of image and older versions, had imgproxy below micro-image (527 against 714 MB). micro-image's lead is smallest, or gone, for a small WebP or JPEG from an ordinary photo.

## Checked and not checked

- **The recorded files are what each server answered.** All 453 addresses come back byte for byte from the docs site's own production build.
- **next/image got Next.js's recommended setup**, `loading="eager"` with `fetchPriority="high"`. With `preload` instead it was 82 to 181 ms slower on the phone and laptop, because `preload` sets no priority. The Comparison page's 2026-12-28 run used `preload`, so it overstates our lead.
- **0.0.9 is slower.** Without #157 the large photo waited for the page's scripts: 293 ms on the laptop in Next.js, against 156 ms now. 0.0.10 has it.
- **The machine was shared.** Another job used about ten of its cores during the CPU run, and probably during the browser runs. The CPU ratios match the quiet run of 2026-12-27 for imgproxy (0.42× against 0.39× for AVIF, 0.41× against 0.42× for WebP, 0.31× in both for JPEG). Firefox's times vary the most, by up to 117 ms between loads of one page.
- **One photo on one machine.** The mix of images on a real site will move every number.
- **Not measured:** Nuxt Image, enhanced-img, responsive-image, imaginary, imageproxy, weserv, and the hosted services. Their rows come from their docs.
- **The time to make a photo** is left out of the load times. `results/proxies.json` has the wait for one photo, on the shared machine.

## Reproduce

`apps/docs/versus/README.md` has the commands. The harness lives there because the site plays back what it records.

## Feeds

The pages under `/vs/` on the docs site.
