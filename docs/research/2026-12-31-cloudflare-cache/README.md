# Can Cloudflare cache the proxy's images without serving a format the browser can't open?

Yes, with the `vary` setting. Cloudflare then keeps one copy per format: 77 of 77 checks passed, and a
repeat request takes 25 ms instead of 49 ms in Montreal and 14 to 16 ms instead of 97 to 105 ms in
Portland. The first request for an image at each Cloudflare location gets slower, by 20 to 151 ms.

**These results come from a Worker that applies the same settings, not from the cache rule itself.**
The rule needs an API token this work didn't have yet.

**Measured on.** 2026-12-31 and 2027-01-01, commit `20d3452`, the published amd64 proxy container, a
Cloudflare Free zone. Montreal is an Intel i9-13900KS on a home connection, Node 26.15.1 in Docker on
WSL2, Playwright 1.66.1 (Chromium 161, Firefox 162, WebKit 27.2). The other cities are GitHub's
`ubuntu-latest` and `macos-latest` runners.

## Formats

One URL answers with AVIF, WebP or JPEG, depending on `Accept`. By default Cloudflare ignores
`Vary: Accept`, so turning on caching alone is wrong:

| Setting                 | Wrong format served                                           |
| ----------------------- | ------------------------------------------------------------- |
| Cache, no `vary`        | WebP and JPEG clients were sent AVIF; 54 checks failed        |
| Cache, `vary` on Accept | None. The three formats each reach `HIT` in every order tried |

The setting is `accept: normalize` with `media_types` `image/avif` and `image/webp`. Cloudflare drops
every other type from `Accept`, so browsers with different headers share a copy. The documentation
says it is available on every plan, Free included.

`normalize` sorts by `q` and then removes it. `image/avif;q=0.1,image/webp;q=0.9` gets AVIF from the
cache and WebP from the proxy. That client accepts both. `q=0` is respected.

Chromium, Firefox and WebKit each loaded AVIF through the cache, and every image decoded. They shared
URLs that a JPEG-only client had asked for first.

## What gets cached

| Answer                                                 | With the cache                     |
| ------------------------------------------------------ | ---------------------------------- |
| Image, `?meta=1`, `?format=webp`                       | `HIT` from the second request      |
| Refused source (403), unknown format (400)             | `BYPASS`, never stored             |
| Source that answers 404 (the proxy answers 502)        | No cache status, marked `no-store` |
| A path that isn't `/cache` (404)                       | Stored, with `max-age=14400` added |
| A source that sends a web page instead of a photo, 200 | `HIT`, for up to 30 days           |

The rule in `harness/rule.json` matches only `/cache`, so the unknown path never reaches it. The web
page case isn't new: the proxy already sends 30 days to browsers and can keep the answer on its own
disk. The proxy needs no change for any row.

A site removed from `ALLOWED_IMAGE_ORIGINS` stays in Cloudflare's cache for up to 30 days, until
somebody purges it.

## Speed

Median milliseconds to the first byte, on an open connection. Both addresses took turns in one run.
"First here" means the proxy already has the file and this Cloudflare location doesn't.

| Cloudflare location | Repeat, no cache | Repeat, cached | First here, no cache | First here, cached |
| ------------------- | ---------------: | -------------: | -------------------: | -----------------: |
| Montreal            |               49 |             25 |                   49 |                 80 |
| Ashburn             |               17 |             12 |                   16 |                 43 |
| Portland, runner 1  |              105 |             14 |                  104 |                251 |
| Portland, runner 2  |               97 |             16 |                   97 |                117 |
| Portland, runner 3  |               97 |             14 |                   97 |                248 |

Full image load in a browser in Montreal, on an open connection, median of 30 loads:

| Browser  | Repeat, no cache | Repeat, cached |
| -------- | ---------------: | -------------: |
| Chromium |               54 |             35 |
| Firefox  |               55 |             33 |
| WebKit   |               55 |             36 |

The first load of an image took 180 to 186 ms without the cache and 362 to 388 ms with it, over 10
loads each. Those two runs were about an hour apart and the proxy had to make each file, so don't read
the gap as the cache's cost. The first table is the fair comparison.

**Why the first request is slower.** The Worker alone, with caching off, adds 0 to 9 ms. The rest comes
with the cache. Cloudflare may be asking a second location before it asks the proxy (tiered cache), but
the zone's setting wasn't readable, so that is a guess.

**When it pays.** In Montreal a hit saves 24 ms and a miss costs 31 ms, so the average request gets
faster once 57% are hits. On Portland runner 3 it takes 65%. A site with few visitors, spread over many
cities, can end up slower. A returning visitor's browser already keeps the image for 30 days.

## Cloudflare's terms

The zone is on the Free plan. The CDN terms (updated 2026-12-14) let Cloudflare limit an account that
uses the CDN "to serve video or a disproportionate percentage of pictures, audio files, or other large
files" without a paid service such as Images or the Developer Platform. They promise reasonable efforts
to give notice. An address that serves only images fits that wording. The images already pass through
Cloudflare today, uncached.

## Checked and not checked

- Checked: the formats in all 6 orders, 60 requests at once, 10 unusual `Accept` headers, `If-None-Match`,
  errors, `?meta=1`, three browsers, and the control without `vary`.
- Not checked: the cache rule itself, and whether the slower first request remains without the Worker.
- Not checked: purging, expiry after 30 days, and locations outside North America.
- One of four runners lost its connection during the run with caching off. Its numbers are missing.

Sources: [`vary` in cache rules](https://developers.cloudflare.com/cache/how-to/cache-rules/settings/),
[how `normalize` works](https://developers.cloudflare.com/cache/concepts/vary/),
[CDN terms](https://www.cloudflare.com/service-specific-terms-application-services/).

## Reproduce

Run the proxy behind a Cloudflare address, then apply the settings in one of two ways:

- **The rule:** `POST` `harness/rule.json` to `/zones/<zone>/rulesets/<id>/rules`, where `<id>` is the
  zone's `http_request_cache_settings` ruleset. A `PUT` on the phase replaces all the zone's cache rules.
- **The Worker:** deploy `harness/worker.js` on the route `<test address>/*`.

```sh
cd docs/research/2026-12-31-cloudflare-cache/harness
node formats.mjs https://<test address>                            # NO_CACHE=1 with no rule
node timing.mjs 40 https://<uncached address> https://<test address>
node browsers.mjs https://<test address> 10                        # needs playwright
```

`raw/*-before.txt` has no cache, `raw/*-worker.txt` has it, and `raw/runners-worker-no-cache.txt` is the
Worker with caching off. `raw/pc-before.txt`, `raw/runners-before.txt` and the timing in
`raw/pc-worker.txt` come from an earlier `timing.mjs` that timed one address at a time.

## Feeds

The decision to cache the live image address.
