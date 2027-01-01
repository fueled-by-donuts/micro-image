# What should deliver a hosted micro-image, and what does it cost?

Cloudflare Workers with R2 storage: about $0.60 to $0.85 per million image loads at the same price worldwide, and nothing per gigabyte. The Worker in `apps/cloud` runs locally and gives the same images as the proxy. Its speed on Cloudflare's network is not measured.

**Measured on.** 2026-12-31, commit `701f2a7` with `apps/cloud` added, macOS on an Apple laptop, Node 24.18.0, wrangler 4.177.0, workerd 2026-12-17. Prices and terms were read the same day from the pages linked below.

## The options

Cost of delivering 200 GB in a month, which is 4 million images of 50 KB.

| Service                                                                       |      200 GB | What decides it                                                                                                                                                                                                                        |
| ----------------------------------------------------------------------------- | ----------: | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cloudflare Workers + R2                                                       | $5 a month¹ | [No bandwidth fee](https://developers.cloudflare.com/r2/pricing/). The Worker reads `Accept` itself, so formats need no CDN feature                                                                                                    |
| [Bunny](https://bunny.net/pricing/cdn/)                                       |    $2 to $6 | Price depends on the region. [Its terms](https://bunny.net/tos/) do not say whether its service may be part of one that is sold. The backup choice                                                                                     |
| [KeyCDN](https://www.keycdn.com/pricing)                                      |          $8 | $0.04 per GB in its cheapest region, and $1 a month for each extra customer zone                                                                                                                                                       |
| [Amazon CloudFront](https://aws.amazon.com/cloudfront/pricing/pay-as-you-go/) |         $17 | After the first free terabyte                                                                                                                                                                                                          |
| [Fastly](https://www.fastly.com/pricing)                                      |         $24 | $0.12 per GB in its cheapest regions                                                                                                                                                                                                   |
| Cloudflare's ordinary CDN                                                     |   Ruled out | [Its terms](https://www.cloudflare.com/service-specific-terms-application-services/) bar sites that mostly serve images below Enterprise, unless they use a paid service such as the Developer Platform, which includes Workers and R2 |

¹ The plan's fee. 4 million loads fit in what it includes.

## What a load costs on Cloudflare

Prices past what the $5 plan includes: [Workers](https://developers.cloudflare.com/workers/platform/pricing/), [Workers Cache](https://developers.cloudflare.com/workers/cache/pricing/), [Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/), [R2](https://developers.cloudflare.com/r2/pricing/).

| Per million loads                       |           Cost | Included each month |
| --------------------------------------- | -------------: | ------------------: |
| Two requests: the gateway and the cache |          $0.60 |     5 million loads |
| CPU, at 4.8 ms a load (an upper bound)  |          $0.10 |     6 million loads |
| Counting, at most one report per load   | $0.00 to $0.15 |   1 million reports |

A load that misses Cloudflare's cache adds one R2 read, $0.36 per million. A new image adds one R2 write, $4.50 per million, and the proxy's CPU: 19 to 230 ms on an i9-13900KS, so 5 to 64 CPU-hours per million new images. Storage is $0.0185 per GB-month.

## What the Worker adds

Medians on loopback, for one 5272px photo at 19 widths. The store is a local file, so these times say what the code costs and nothing about a network.

|                                       |   Median |      p95 | CPU per request |
| ------------------------------------- | -------: | -------: | --------------: |
| Made on request, through the Worker   | 253.8 ms | 434.4 ms |    not measured |
| Already stored, through the Worker    |   4.5 ms |   9.4 ms |          4.8 ms |
| Held in memory by the proxy, directly |   0.3 ms |   0.5 ms |          0.2 ms |

The Worker's 4.8 ms includes the local stand-ins for R2 and Durable Objects, which Cloudflare runs outside the Worker. It is an upper bound on the billed CPU.

## Choices the platform forced

- **Workers Cache, not the older Cache API.** The [Cache API](https://developers.cloudflare.com/workers/runtime-apis/cache/) stores in one data centre only. [Workers Cache](https://developers.cloudflare.com/workers/cache/) has a second, shared tier, and makes simultaneous requests for one image wait for a single answer.
- **Two entrypoints.** A cached entrypoint does not run on a hit, and the site, `Accept` and the count need code on every load. So the default entrypoint is uncached, and calls a cached one with one canonical url.
- **The purge runs in the cached entrypoint.** [A purge](https://developers.cloudflare.com/workers/cache/purge/) reaches only the cache of the entrypoint that asks for it.
- **Every error says `no-store`.** Without a `Cache-Control` header, Workers Cache keeps a 404 for three minutes.

## Checked and not checked

- Checked: 16 kinds of request give the same status, body and headers through the Worker and from the proxy, first made and then stored. Also limits, clearing, separation between sites, and a proxy that is down. All run in Cloudflare's local runtime, in front of the real proxy (`apps/cloud/src/worker.test.ts`).
- Checked once by hand, in the plain runtime: a proxy that drops the connection halfway through an image, and an 11 MB image sent over 35 seconds. The first visitor gets the original, and the second gets the whole image. The test tool routes requests through Node, where a half-sent answer hangs, so the suite does not cover these.
- **Not checked: Cloudflare's cache.** The local runtime does not have it. Hit rate, the shared tier, and purging by tag need a deployment.
- **Not checked: speed for visitors.** A proxy on its own domain costs the first image a new connection, 82 to 91 ms in [an earlier run](../2026-12-31-browsers-http2-hosted/). A customer's hostname on Cloudflare pays that too, unless the browser can reuse the page's connection.
- **Not settled: one clause.** [Cloudflare's terms](https://www.cloudflare.com/terms/) bar "a virtual private network or other similar proxy services". A service that returns only resized images of listed sites does not look like one. Cloudflare has not been asked.
- **Known gap: strangers can use up a site's new images.** Every width, and every query string on the source url, is a new image. One visitor is held to about 120 a minute in each Cloudflare location, which would take 7 hours to use up 50,000, and many addresses at once would take less. Allowing only the widths `<Image>` asks for would not end it, because of the query strings. Signed urls would, and a page without a server cannot sign. The monthly limit caps the cost.

## Reproduce

```sh
npm ci
npm run build -w micro-image-cache
npm run test -w micro-image-cloud
node docs/research/2026-12-31-cloud-delivery/measure.mjs
```

## Feeds

ADR 0018.
