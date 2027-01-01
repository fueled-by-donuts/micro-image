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
