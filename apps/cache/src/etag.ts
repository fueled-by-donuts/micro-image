import { hash } from "node:crypto";

/** One hash per held body, however many requests it answers. */
const etags = new WeakMap<Buffer, string>();

/** A strong validator: the same bytes give the same tag in every process. */
export function etagFor(body: Buffer): string {
  let etag = etags.get(body);

  if (etag === undefined) {
    etag = `"${hash("sha1", body, "base64url")}"`;
    etags.set(body, etag);
  }

  return etag;
}

/**
 * Does an `If-None-Match` value name this tag? The comparison is the weak one
 * RFC 9110 §13.1.2 requires, because a CDN that recompresses a response turns
 * its tag into `W/"…"`.
 */
export function matchesEtag(ifNoneMatch: string | undefined, etag: string): boolean {
  if (!ifNoneMatch) {
    return false;
  }

  return ifNoneMatch.split(",").some((candidate) => {
    const tag = candidate.trim();
    return tag === "*" || tag.replace(/^W\//, "") === etag;
  });
}
