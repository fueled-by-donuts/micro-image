# What else is on the market besides the tools we already compared?

Nothing found combines a self-hosted proxy, a component for several frameworks and a file chosen for the photo's box without the developer writing `sizes`. mod_pagespeed comes closest, inside Apache or nginx. The newer competition is young: DeSource Image, srcset, Openinary, Keenpix and imgt all started after June 2025. Of the four other image servers tested that can make AVIF, each used 3.3 to 15.9 times the CPU of micro-image's proxy for it.

This continues [the first comparison](../2026-12-31-rival-image-tools/README.md), which has next/image, unpic, astro:assets, vite-imagetools, openimg, imgproxy, ipx, imagor and thumbor.

**Measured on.** 2026-12-31. The published micro-image proxy container (`sha256:049ba9e1…`), Intel i9-13900KS, Docker on WSL2, three cores for the servers and a fourth for the load. imgproxy 4.0.28, weserv 5.x (`sha256:450ff061…`), flyimg 1.12.13, webp_server_go 0.16.5, image-optimize 2.0.1, imaginary 1.2.4. Another job kept the machine busy, so CPU is shown as a ratio.

## What changed in browsers

`sizes="auto"` works in Chrome 126, Firefox 150 and Safari 27, and [web.dev called it Baseline in September 2026](https://web.dev/blog/web-platform-09-2026). The browser then measures a lazy photo's box itself, so any tool that writes a `srcset` can offer what micro-image does for lazy photos by adding one attribute. It doesn't work on eager photos, such as the one at the top of a page. What stays ours for lazy photos is the file every 100px, the proxy, and the proportions read at build time.

## Components and build tools

Weekly npm downloads and GitHub stars are from 2026-12-31. For a new package, many of the downloads can be mirrors and bots.

| Tool                                                               |                   Use | Started  | What it is                                                                          | Against micro-image                                                                                  |
| ------------------------------------------------------------------ | --------------------: | -------- | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| [Nuxt Image](https://github.com/nuxt/image)                        |                  675K | 2020     | Nuxt's own component, with ipx or a service behind it                               | The most used tool we have no page for. Nuxt only                                                    |
| [NgOptimizedImage](https://angular.dev/guide/image-optimization)   | 6.8M (all of Angular) | 2022     | Writes `srcset` from the `sizes` you give it                                        | Makes no files. It needs an image service or your own loader                                         |
| [DeSource Image](https://github.com/DeSource-Labs/image)           |        6.5K, 15 stars | May 2026 | React, Next.js, Angular, Svelte. 46 services, and ipx when there is none            | The closest component. You write `sizes`, and its own server is ipx                                  |
| [srcset](https://github.com/TrigenSoftware/srcset)                 |         0.3K, 0 stars | Jul 2026 | React, Preact, Svelte. Vite, webpack and Rspack, or URLs for imgproxy               | The same parts as ours, but photos from a CMS need imgproxy or Cloudflare                            |
| [responsive-image](https://github.com/simonihmig/responsive-image) |         8K, 215 stars | 2016     | Ember, Lit, Solid, Svelte, React. Local files or a service                          | No server of its own                                                                                 |
| [Urami](https://urami.dev)                                         |        0.4K, 91 stars | 2022     | React, Vue, Svelte, Solid and Astro, with a handler for your own server and a cache | The nearest in shape. You give a width in pixels, and it makes WebP and JPEG unless you ask for more |

## Image servers you run yourself

| Server                                                                                                                  | Stars | Started  | What it does well                                                                           | Limits                                              |
| ----------------------------------------------------------------------------------------------------------------------- | ----: | -------- | ------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| [imageflow](https://github.com/imazen/imageflow)                                                                        | 4,487 | 2014     | Its own Rust image engine, a disk cache, S3 and Azure                                       | The server is ASP.NET. AGPL or a paid license       |
| [Glide](https://github.com/thephpleague/glide)                                                                          | 2,630 | 2014     | A PHP library for apps that already run PHP                                                 | Not a server on its own                             |
| [webp_server_go](https://github.com/webp-sh/webp_server_go)                                                             | 2,009 | 2020     | Keeps the photo's URL and picks WebP, AVIF or JPEG XL for the browser. Results on disk      | One quality for all formats. GPL                    |
| [AWS Dynamic Image Transformation](https://github.com/aws-solutions/dynamic-image-transformation-for-amazon-cloudfront) | 1,473 | 2017     | Runs in your AWS account, behind CloudFront                                                 | AWS only                                            |
| [flyimg](https://github.com/flyimg/flyimg)                                                                              | 1,233 | 2016     | AVIF by default, face crops, results on disk or S3                                          | PHP and ImageMagick, the most CPU for WebP and JPEG |
| [Openinary](https://github.com/openinary/openinary)                                                                     |   489 | Jul 2025 | Uploads, a dashboard, video and face crops. 489 stars in 17 months                          | Meant to store your photos. AGPL                    |
| [dali](https://github.com/olxgroup-oss/dali)                                                                            |   187 | 2020     | A small Rust service that OLX uses                                                          | Its README lists no AVIF output                     |
| [image-optimize](https://github.com/MTSWebServices/image-optimize)                                                      |    74 | 2021     | A small sharp service with metrics and strict source rules                                  | No cache. The most CPU for AVIF                     |
| [imgt](https://github.com/fashn-AI/imgt)                                                                                |    15 | Sep 2026 | Runs in your Cloudflare account, on Rust and libvips. Its authors estimate 75% under Vercel | WebP only. Cloudflare only                          |
| [Keenpix](https://github.com/lord007tn/keenpix)                                                                         |     9 | May 2026 | Projects, analytics, signed URLs. Hosted from $9 a month                                    | Needs Postgres and Dragonfly. AGPL                  |

**[mod_pagespeed](https://modpagespeed.com/self-hosted-image-optimization/)** is separate from these, because it runs inside Apache or nginx. Apache's version is archived, and this is a maintained one under Apache 2.0. Its docs say a worker resizes each photo per viewport class and pixel density at the original URL, so the site needs no `srcset`. It works without a component. A viewport class is coarser than a photo's box.

**Supabase Storage** uses imgproxy, and charges [$5 for 1,000 original photos](https://supabase.com/docs/guides/platform/manage-your-usage/storage-image-transformations) after the first 100.

### CPU, size and memory

CPU as a multiple of micro-image's, for photos no server had seen, 3 requests at a time. Quality 50 for AVIF and 75 for WebP and JPEG. Median of 5 rounds, with the servers taking turns.

| Job                                 | imgproxy | weserv | flyimg | webp_server_go | image-optimize | imaginary |
| ----------------------------------- | -------: | -----: | -----: | -------------: | -------------: | --------: |
| 19 widths of one 5272px photo, AVIF |     1.8× |   3.7× |   4.2× |           7.8× |          15.9× |   no AVIF |
| 19 widths of one 5272px photo, WebP |     3.0× |   3.0× |   8.3× |           3.7× |           4.6× |      2.7× |
| 19 widths of one 5272px photo, JPEG |     2.8× |   2.8× |  12.8× |              – |           4.5× |      3.5× |
| 5272px photo to 1200px, AVIF        |     1.7× |   3.8× |   4.0× |           6.6× |          13.2× |   no AVIF |
| 5272px photo to 1200px, WebP        |     1.3× |   1.2× |   5.0× |           2.5× |           1.9× |      1.6× |
| 5272px photo to 1200px, JPEG        |     1.3× |   1.5× |   7.2× |              – |           2.3× |      1.9× |
| 1600px photo to 400px, AVIF         |     1.6× |   3.6× |   3.3× |           5.9× |          12.0× |   no AVIF |
| 1600px photo to 400px, WebP         |     1.1× |   1.0× |   6.4× |           1.9× |           1.7× |      1.2× |
| 1600px photo to 400px, JPEG         |     0.9× |   0.8× |   8.7× |              – |           1.7× |      1.0× |

weserv and imgproxy use less CPU than micro-image for a small JPEG.

The 1200px AVIF, scored with SSIMULACRA2 against a lossless resize. Higher is closer to the original.

| Server         |    File | Score |
| -------------- | ------: | ----: |
| image-optimize | 52.7 KB |  67.5 |
| micro-image    | 50.5 KB |  65.3 |
| imgproxy       | 48.8 KB |  64.1 |
| flyimg         | 53.7 KB |  63.9 |
| webp_server_go | 43.5 KB |  60.3 |
| weserv         | 48.6 KB |  59.4 |

image-optimize uses sharp's default AVIF effort, as ipx does. It scores 2.2 points higher for 4% more bytes, which is the same gap the first comparison found.

Peak memory was 419 MB for micro-image, 459 for imgproxy, 786 for image-optimize, 1,306 for flyimg, 1,515 for imaginary and 2,879 for weserv. webp_server_go ran as two containers, one for each format, and they used 2,905 MB together.

## Hosted services

Prices are from each vendor's page on 2026-12-31. [The browser and hosted test](../2026-12-31-browsers-http2-hosted/README.md) has the file sizes of Cloudinary, imgix and ImageKit.

| Service                                                                 | Free each month       | Then                                                                                    | What you pay for                  |
| ----------------------------------------------------------------------- | --------------------- | --------------------------------------------------------------------------------------- | --------------------------------- |
| [Vercel](https://vercel.com/docs/image-optimization/limits-and-pricing) | 5,000 transformations | $0.05–0.08 per 1,000, $4–6.40 per 1M cache writes, $0.40–0.64 per 1M cache reads        | Each photo made, stored and read  |
| [Cloudflare Images](https://developers.cloudflare.com/images/pricing/)  | 5,000 transformations | $0.50 per 1,000                                                                         | Each width of each photo, monthly |
| [Bunny Optimizer](https://bunny.net/pricing/optimizer/)                 | –                     | $9.50 per website                                                                       | A flat price, traffic apart       |
| [ImageKit](https://imagekit.io/plans/)                                  | 20 GB                 | $9 for 40 GB, $89 for 225 GB                                                            | Traffic                           |
| [TwicPics](https://www.twicpics.com/pricing)                            | 3 GB                  | $19 for 40 GB, $99 for 250 GB                                                           | Traffic                           |
| [imgix](https://www.imgix.com/pricing)                                  | A 30-day trial        | $25 for 100 credits                                                                     | Storage, traffic and some edits   |
| [Cloudinary](https://cloudinary.com/pricing)                            | 25 credits            | $99 for 225 credits. One is 1,000 transformations, 1 GB stored or 1 GB of image traffic | Credits                           |
| [Uploadcare](https://uploadcare.com/pricing/)                           | 1,000 operations      | $79 for 5,000 operations and 25 GB                                                      | Operations, traffic and storage   |
| [Fastly](https://www.fastly.com/pricing)                                | 100,000 requests      | $0.50 per 10,000                                                                        | Every request                     |

Cloudflare counts each width apart. micro-image offers up to 19 widths, so a photo that visitors open in all of them would cost 19 transformations a month there. A server of our own has no such count, but it is one server in one city, and these services answer from many.

## Which ones deserve a page

1. **Cloudflare Images, Vercel's image optimization and Cloudinary.** They charge by use, and a self-hosted proxy doesn't. The pages would compare price and file size. A live figure needs accounts with each of them.
2. **Nuxt Image.** `@micro-image/vue` is on npm and works in Nuxt. Nuxt Image is the most used tool without a page.
3. **flyimg and webp_server_go.** The harness here already runs both.

DeSource Image, srcset, Openinary, Keenpix and imgt are worth checking again in a few months. They have few users today.

## Checked and not checked

- **Every CPU number has a new source photo behind it.** The first run gave flyimg 0.02×, because it ignores the query string and answered from its cache. The address now changes in the path.
- **CPU and memory come from each container's cgroup**, so ImageMagick processes that flyimg starts are counted.
- **imgproxy differs from the first comparison** for the 19 AVIF widths: 1.8× here against 2.4× there. The shared machine moves the ratios by about that much, so differences under 1.5× mean little. The ranges are in `raw/servers.json`.
- **AVIF speed is 6 for micro-image and imgproxy, and the default for the others.** A slower setting costs more CPU and makes a better file.
- **imaginary's container is from 2020.** Its code has changed since.
- **webp_server_go does not convert to JPEG** here, so that row is empty.
- **weserv blocks private addresses.** The test removed that rule to reach the test photos.
- **One photo for each size.** Load times in a browser were not measured for any tool here.
- **From docs only:** imageflow, Glide, Openinary, dali, imgt, Keenpix, mod_pagespeed, the AWS solution, every component and every price. imgt's saving is its authors' estimate.
- **Not found:** Gumlet's and Netlify's prices could not be read from the pages opened. Akamai, Sirv and image tools inside a CMS were not compared.
- **AVIF support in the hosted services** was not on most pricing pages, so the table leaves it out.

## Reproduce

It needs a Docker host on amd64 in `DOCKER_HOST`, and the photos that `apps/docs/versus/photos.mjs` makes, copied into `harness/photos/`.

```sh
bash docs/research/2026-12-31-image-tools-market/harness/servers.sh 5
node docs/research/2026-12-31-image-tools-market/harness/score.mjs # needs ssimulacra2 and sharp
```

## Feeds

Nothing yet. It is the list to pick the next `/vs/` pages from.
