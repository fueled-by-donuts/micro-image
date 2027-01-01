import { WorkerEntrypoint } from "cloudflare:workers";
import { cacheControl } from "../../cache/src/contract";
import { meter, refuse, sendToOriginal, visitorHeader } from "./answers";
import { siteById } from "./sites";

/** After this an image is made again, as it would be when a browser's copy runs out. */
const storedForMs = 30 * 24 * 60 * 60 * 1000;

/**
 * Larger answers are passed on without being stored. Storing means holding the bytes, and an
 * isolate has 128 MB for every request it is answering.
 */
const maxStoredBytes = 10 * 1024 * 1024;

/** The proxy gives an origin 10 s and then has to encode. */
const proxyTimeoutMs = 30_000;

/** For an old copy that stands in, as the proxy does with an original after a failure. */
const briefly = "public, max-age=60";

const json = "application/json";

const sha256 = async (text: string) =>
  new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))).toHex();

interface Props {
  site: string;
}

/**
 * Answers a canonical url from the store, or from the proxy on the first request. Cloudflare
 * keeps what this returns and answers the next request without running it, so it must depend on
 * nothing but the url and `props`. `index.ts` has already checked both. The visitor's address only
 * decides whether an image is made, and a refusal is never kept for the next visitor.
 */
export class Images extends WorkerEntrypoint<Env, Props> {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const image = url.searchParams.get("image")!;
    const wantsMeta = url.searchParams.has("meta");
    const folder = await this.#folder(image);
    const key = folder + variantOf(url.searchParams);

    const stored = await this.env.STORE.get(key).catch((error: unknown) => {
      console.error("the store could not be read", error);
      return null;
    });

    const answerStored = ({ body, httpMetadata, customMetadata }: R2ObjectBody, caching: string) =>
      cacheable(body, folder, {
        "Content-Type": httpMetadata?.contentType ?? "",
        "Cache-Control": caching,
        ETag: customMetadata?.etag ?? "",
      });

    if (stored && Date.now() - Number(stored.customMetadata?.madeAt) < storedForMs) {
      return answerStored(stored, cacheControl);
    }

    /** For when no image can be made: an old copy if there is one, or else the original. */
    const standIn = (status: number, error: string) => {
      if (stored) {
        return answerStored(stored, briefly);
      }
      return wantsMeta ? refuse(status, { error }) : sendToOriginal(image);
    };

    const site = siteById(this.env.SITES, this.ctx.props.site)!;

    if (meter.isOver(site, "newImages")) {
      return standIn(429, "this site has made all its new images for this month");
    }

    if (!(await this.#mayMake(request, wantsMeta))) {
      return standIn(429, "too many new images at once, so try again in a minute");
    }

    const made = await this.#askProxy(`/cache${url.search}`, "GET", this.env.PROXY_ACCESS_TOKEN);

    // A 401 is this Worker's wrong token, which the browser can do nothing about. An error that
    // is not JSON came from something in front of the proxy.
    if (!made || made.status === 401 || (made.status !== 200 && !made.type.startsWith(json))) {
      console.error("the proxy did not answer", made?.status);
      return standIn(502, "the image could not be made");
    }

    await stored?.body.cancel();

    if (made.status !== 200) {
      return cacheable(
        made.body,
        folder,
        { "Content-Type": json, "Cache-Control": "no-store" },
        made.status
      );
    }

    // The proxy relays bytes whose type it does not know. Served from here they could be
    // anything, so the browser gets them from the site that has them.
    if (!made.type.startsWith("image/") && !(wantsMeta && made.type.startsWith(json))) {
      return cacheable(
        null,
        folder,
        { Location: image, "Cache-Control": "public, max-age=3600" },
        302
      );
    }

    const answer = cacheable(made.body, folder, {
      "Content-Type": made.type,
      "Cache-Control": made.caching,
      ETag: made.etag,
    });

    // The proxy gives a failed conversion a minute, and the original stands in meanwhile.
    if (made.caching !== cacheControl) {
      return answer;
    }

    meter.add(site.id, "newImages", (work) => this.ctx.waitUntil(work));

    if (made.body instanceof ArrayBuffer) {
      this.ctx.waitUntil(
        this.env.STORE.put(key, made.body, {
          httpMetadata: { contentType: made.type, cacheControl },
          customMetadata: { etag: made.etag, madeAt: String(Date.now()) },
        }).catch((error: unknown) => console.error("the image was not stored", error))
      );
    }

    return answer;
  }

  /**
   * Forgets every copy of one image: the proxy's, then the store's, then the cache's. In that
   * order no layer can refill from one that still holds the old picture. An answer being made
   * during the call can still store it, and a second call clears that. Here and not in
   * `index.ts` because a purge only reaches the cache of the entrypoint that asks for it.
   */
  async clear(image: string): Promise<void> {
    const forgotten = await this.#askProxy(
      `/cache?${new URLSearchParams({ image })}`,
      "DELETE",
      this.env.PROXY_CLEAR_TOKEN
    );

    if (forgotten?.status !== 204) {
      throw new Error(`the proxy answered ${forgotten?.status ?? "nothing"} to a clear`);
    }

    const folder = await this.#folder(image);
    let page: R2Objects;

    // Deleting shrinks the listing, so every round starts from the top.
    do {
      page = await this.env.STORE.list({ prefix: folder });
      await this.env.STORE.delete(page.objects.map(({ key }) => key));
    } while (page.truncated);

    // undefined in the local runtime, which has no such cache
    const purged = await this.ctx.cache?.purge({ tags: [tagOf(folder)] });

    if (purged && !purged.success) {
      throw new Error(`the cache was not purged: ${JSON.stringify(purged.errors)}`);
    }
  }

  /**
   * Any address on a site's origins is a new image, with a made-up width or query string. This
   * keeps one visitor from using up the site's month in minutes. Nothing already made is limited.
   */
  async #mayMake(request: Request, wantsMeta: boolean): Promise<boolean> {
    const visitor = request.headers.get(visitorHeader);

    if (!visitor) {
      return true;
    }

    const { success } = await this.env.NEW_IMAGES.limit({
      key: `${this.ctx.props.site}/${networkOf(visitor)}`,
      delta: wantsMeta ? 1 : 5,
    });

    return success;
  }

  async #folder(image: string): Promise<string> {
    return `${this.ctx.props.site}/${await sha256(image)}/`;
  }

  /** The answer with its whole body, or a stream of it past `maxStoredBytes`. */
  async #askProxy(path: string, method: string, token: string) {
    const giveUp = new AbortController();
    const timer = setTimeout(() => giveUp.abort(), proxyTimeoutMs);

    try {
      const response = await fetch(new URL(path, this.env.PROXY_URL), {
        method,
        // the proxy never redirects, and the token must not follow one
        redirect: "manual",
        headers: { Authorization: `Bearer ${token}` },
        signal: giveUp.signal,
      });
      // Absent when something in front of the proxy compressed the answer. The proxy's own cap,
      // UPSTREAM_MAX_BYTES, bounds those.
      const length = Number(response.headers.get("Content-Length") ?? 0);

      return {
        status: response.status,
        type: response.headers.get("Content-Type") ?? "",
        caching: response.headers.get("Cache-Control") ?? "no-store",
        etag: response.headers.get("ETag") ?? "",
        // Read here, so a connection that breaks halfway is a proxy that did not answer. A stream
        // goes at the visitor's speed, which the time limit must not cut short.
        body: length > maxStoredBytes ? response.body : await response.arrayBuffer(),
      };
    } catch (error) {
      console.error("the proxy could not be reached", error);
      return undefined;
    } finally {
      clearTimeout(timer);
    }
  }
}

/** Tagged, so that a clear reaches it in Cloudflare's cache. */
function cacheable(
  body: BodyInit | null,
  folder: string,
  headers: Record<string, string>,
  status = 200
): Response {
  return new Response(body, { status, headers: { ...headers, "Cache-Tag": tagOf(folder) } });
}

/** One home or phone holds a whole IPv6 /64, so its addresses count as one visitor. */
const networkOf = (ip: string) =>
  ip.includes(":") ? ip.split("::")[0]!.split(":").slice(0, 4).join(":") : ip;

const tagOf = (folder: string) => folder.slice(0, -1).replace("/", "-");

/** Such as `format-avif__width-400`. With no options at all it is `source`. */
function variantOf(params: URLSearchParams): string {
  const parts = [...params].filter(([name]) => name !== "image").map((pair) => pair.join("-"));
  return parts.join("__") || "source";
}
