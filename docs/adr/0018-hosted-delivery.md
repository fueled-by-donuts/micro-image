---
status: proposed
---

# The hosted proxy is delivered by a Cloudflare Worker that stores and never resizes

`VISION.md` left open how a hosted proxy delivers its images. It has to be near visitors, serve AVIF, WebP or the original from one url, keep customers apart, and clear a single image on request.

**Decision.** `apps/cloud` is a Cloudflare Worker with R2 storage in front of the open-source proxy. It checks the site, picks the format, stores what the proxy made, and counts loads. It does not resize. Bunny is the backup if Cloudflare turns out slower or refuses the use.

- **Cost.** About $0.60 to $0.85 per million loads past the plan, with no bandwidth fee. Every CDN compared that bills per gigabyte costs more or depends on the region (`docs/research/2026-12-31-cloud-delivery/`).
- **One contract.** The Worker imports the proxy's own rules for parsing, format choice and headers from `apps/cache/src/contract.ts`. A test compares its answers with the proxy's.
- **What the proxy gained, self-hosters have too.** `ACCESS_TOKEN` closes it to everyone but the server in front of it, and `CLEAR_TOKEN` turns on `DELETE /cache`.
- **Sites are a list in the config.** No accounts, billing or dashboard until someone outside asks for them.

**What we gave up.**

- The delivery layer only runs on Cloudflare. A self-hoster puts any CDN in front of the proxy instead, and gets the same urls.
- Limits are approximate. Exact ones would add a lookup to every load.
- Images keep the encoder that made them for up to 30 days in R2, and as long again in Cloudflare's cache. A better encoder reaches a site gradually.

This becomes accepted when a deployment on our own sites shows it is at least as fast as the proxy alone, and Cloudflare has confirmed that its terms allow the service.
