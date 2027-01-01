# micro-image cloud

The hosted version of the proxy: a Cloudflare Worker that stores finished images and delivers them, in front of the same open-source proxy anyone can run. It answers the proxy's own urls with the proxy's own bytes, so a site moves between hosted and self-hosted by changing one address. Nothing is deployed yet. ADR 0018 has the reasons, and `docs/research/2026-12-31-cloud-delivery/` the numbers.

## What happens to a request

1. **`src/index.ts` runs every time.** It finds the site by hostname, refuses images from origins the site does not list, picks AVIF, WebP or the source format from `Accept`, and counts the load.
2. **Cloudflare's cache answers** if it holds that image. It keeps one copy per site, image and variant.
3. **`src/images.ts` runs if it does not.** It reads the image from R2.
4. **The proxy makes the image** if R2 does not have it either. The Worker stores the result for 30 days.

If the proxy is down, or a site is over its monthly limit, the browser is redirected to the original image. The page still shows its picture, unresized. Only origins a site lists can be redirected to.

Two answers differ from the proxy's. An image whose origin sends no image type is redirected to, where the proxy relays its bytes. Errors say `no-store`.

## Run it here

No Cloudflare account is used. The Worker runs in Cloudflare's own runtime, in front of the real proxy:

```sh
npm run build -w micro-image-cache
npm run start:local -w micro-image-cloud -- https://www.example.com
```

It prints an address to use as the component's `url`, for images from the origins you name. Local runs have no Cloudflare cache, so every request goes to step 3.

## Sites

`SITES` in `wrangler.jsonc` is the whole customer list. A change takes a deploy.

| Field              | Meaning                                                                              |
| ------------------ | ------------------------------------------------------------------------------------ |
| `id`               | Names the site's files and counts. Changing it starts both from nothing.             |
| `hosts`            | Hostnames that answer for the site                                                   |
| `sources`          | Origins its images may come from, such as `https://www.acme.example`                 |
| `monthlyLoads`     | Images delivered per calendar month (UTC). Past it, browsers get the original        |
| `monthlyNewImages` | Images made per month. Past it, images already made are served, and new ones are not |

One visitor can also have 120 new images made per minute on each site, or 600 sizes looked up (`NEW_IMAGES` in `wrangler.jsonc`). Past that they get the originals, and everything already made as usual.

Limits are not exact. Each running copy of the Worker reports its counts every 10 seconds, so a site can pass its limit by what all copies serve in between.

## Operate it

Both calls take `Authorization: Bearer <ADMIN_TOKEN>`, on any of the site's hostnames.

- `DELETE /cache?image=<url>` forgets every size and format of one image: in the proxy, in R2 and in Cloudflare's cache. A browser keeps its own copy for up to 30 days. If someone requests the image during the call, the old one can be stored again, and a second call clears it.
- `GET /usage` returns the site's loads and new images for the last 12 months.

## Deploy it

This needs an account on the Workers Paid plan.

1. Run the proxy container with `ALLOWED_IMAGE_ORIGINS=*`, `ACCESS_TOKEN` and `CLEAR_TOKEN`. The Worker holds the list of sites, and the token keeps everyone else out. Leave `CACHE_DIR` unset: R2 stores the images. Run one container, because a clear only reaches the one that answers it.
2. Create the bucket, and have it drop old files. The Worker makes an image again after 30 days. The extra week leaves an old copy to send if the proxy is down that day.
   ```sh
   npx wrangler r2 bucket create micro-image-cloud
   npx wrangler r2 bucket lifecycle add micro-image-cloud expire --expire-days 37
   ```
3. Set `PROXY_URL` and `SITES` in `wrangler.jsonc`, and add each hostname under `routes` with `"custom_domain": true`.
4. Set the secrets with `npx wrangler secret put`: `ADMIN_TOKEN`, `PROXY_ACCESS_TOKEN` (the proxy's `ACCESS_TOKEN`) and `PROXY_CLEAR_TOKEN` (its `CLEAR_TOKEN`).
5. Run `npx wrangler deploy`. Request one image twice, and check that the second answer has `Cf-Cache-Status: HIT`. Clear it, and check that the next one does not.
