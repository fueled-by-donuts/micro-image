import {
  isSupportedFormat,
  matchesEtag,
  negotiateFormat,
  notAnImageUrl,
  originNotAllowed,
  parseCacheOptions,
  securityHeaders,
  unsupportedFormat,
} from "../../cache/src/contract";
import { meter, refuse, sendToOriginal, visitorHeader } from "./answers";
import { readSource, siteByHost, type Site } from "./sites";

export { Images } from "./images";
export { Usage } from "./usage";

/**
 * Runs on every request. The urls and answers are the self-hosted proxy's, so a site moves
 * between the two by changing one address.
 */
export default {
  async fetch(request, env, ctx): Promise<Response> {
    const response = await answer(request, env, ctx);

    for (const [name, value] of Object.entries(securityHeaders)) {
      response.headers.set(name, value);
    }

    return response;
  },
} satisfies ExportedHandler<Env>;

async function answer(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const url = new URL(request.url);
  const site = siteByHost(env.SITES, url.hostname);

  if (!site) {
    return refuse(404, { error: "no site is set up for this address" });
  }

  const reads = request.method === "GET" || request.method === "HEAD";

  if (url.pathname === "/cache" && reads) {
    const response = await answerImage(request, url.searchParams, site, ctx);
    return request.method === "HEAD" ? new Response(null, response) : response;
  }

  if (url.pathname === "/cache" && request.method === "DELETE") {
    return (await isAdmin(request, env)) ? clearImage(url.searchParams, site, ctx) : unauthorized();
  }

  if (url.pathname === "/usage" && reads) {
    return (await isAdmin(request, env))
      ? refuse(200, {
          site: site.id,
          limits: { loads: site.monthlyLoads, newImages: site.monthlyNewImages },
          months: await env.USAGE.getByName(site.id).months(),
        })
      : unauthorized();
  }

  return refuse(404, { error: "not found" });
}

async function answerImage(
  request: Request,
  params: URLSearchParams,
  site: Site,
  ctx: ExecutionContext
): Promise<Response> {
  const requested = parseCacheOptions({
    image: "",
    width: read(params, "width"),
    quality: read(params, "quality"),
    format: read(params, "format"),
    blur: read(params, "blur"),
  });

  if (requested.format !== undefined && !isSupportedFormat(requested.format)) {
    return refuse(400, unsupportedFormat(requested.format));
  }

  const source = readSource(site, read(params, "image") ?? "");

  if (!source) {
    return refuse(400, { error: notAnImageUrl });
  }

  if (!source.allowed) {
    return refuse(403, { error: originNotAllowed(new URL(source.url).origin) });
  }

  const wantsMeta = params.has("meta");

  if (meter.isOver(site, "loads")) {
    return wantsMeta
      ? refuse(429, { error: "this site has used all its loads for this month" })
      : sendToOriginal(source.url);
  }

  const negotiated = !wantsMeta && requested.format === undefined;
  const options = wantsMeta
    ? { meta: "1" }
    : {
        blur: requested.blur,
        format: requested.format ?? negotiateFormat(request.headers.get("Accept") ?? undefined),
        quality: requested.quality,
        width: requested.width,
      };

  // One url per answer, whatever the order or spelling of the request, because the url is the
  // cache key. The host is not part of the key and `props` is, so sites share nothing.
  const canonical = new URL("https://images/cache");

  for (const [name, value] of Object.entries(options)) {
    if (value !== undefined) {
      canonical.searchParams.set(name, String(value));
    }
  }

  canonical.searchParams.set("image", source.url);

  const made = await ctx.exports.Images({ props: { site: site.id } }).fetch(canonical, {
    redirect: "manual",
    headers: { [visitorHeader]: request.headers.get(visitorHeader) ?? "" },
  });

  const headers = new Headers(made.headers);
  headers.delete("Cache-Tag");

  if (made.status !== 200) {
    return new Response(made.body, { status: made.status, headers });
  }

  meter.add(site.id, "loads", (work) => ctx.waitUntil(work));

  if (negotiated) {
    headers.set("Vary", "Accept");
  }

  const etag = (headers.get("ETag") ?? "").replace(/^W\//, "");

  if (etag && matchesEtag(request.headers.get("If-None-Match") ?? undefined, etag)) {
    await made.body?.cancel();
    headers.delete("Content-Length");
    return new Response(null, { status: 304, headers });
  }

  return new Response(made.body, { headers });
}

async function clearImage(
  params: URLSearchParams,
  site: Site,
  ctx: ExecutionContext
): Promise<Response> {
  const source = readSource(site, read(params, "image") ?? "");

  if (!source) {
    return refuse(400, { error: notAnImageUrl });
  }

  try {
    await ctx.exports.Images({ props: { site: site.id } }).clear(source.url);
  } catch (error) {
    console.error("an image was not cleared", error);
    return refuse(502, { error: "the image was not cleared everywhere, so try again" });
  }

  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}

/** A repeated parameter reads as "a,b", as it does in the proxy, which no option accepts. */
function read(params: URLSearchParams, name: string): string | undefined {
  return params.has(name) ? params.getAll(name).join(",") : undefined;
}

const unauthorized = () =>
  refuse(401, { error: "a valid token is required" }, { "WWW-Authenticate": "Bearer" });

/** Digests have one length, so the comparison's time says nothing about the token. */
async function isAdmin(request: Request, env: Env): Promise<boolean> {
  if (!env.ADMIN_TOKEN) {
    return false;
  }

  const digest = (value: string) =>
    crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  const [given, expected] = await Promise.all([
    digest(request.headers.get("Authorization") ?? ""),
    digest(`Bearer ${env.ADMIN_TOKEN}`),
  ]);

  return crypto.subtle.timingSafeEqual(given, expected);
}
