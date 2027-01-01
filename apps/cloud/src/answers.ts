import { Meter } from "./meter";
import { env } from "cloudflare:workers";

/** Shared by both entrypoints when they run in one isolate. */
export const meter = new Meter((site, month, counts) =>
  env.USAGE.getByName(site).add(month, counts)
);

/** Cloudflare sets it on every request, so a visitor cannot choose it. */
export const visitorHeader = "CF-Connecting-IP";

/** Errors are never cached: without the header Cloudflare would keep a 404 for three minutes. */
export function refuse(status: number, body: object, headers: HeadersInit = {}): Response {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store", ...Object.fromEntries(new Headers(headers)) },
  });
}

/**
 * The page still shows its picture, at its original size, when this service cannot make one.
 * Only for an image the site lists, so it cannot be used to send people elsewhere.
 */
export function sendToOriginal(image: string): Response {
  return new Response(null, {
    status: 302,
    headers: { Location: image, "Cache-Control": "no-store" },
  });
}
