import { hash, timingSafeEqual } from "node:crypto";

const digest = (value: string) => hash("sha256", value, "buffer");

/**
 * Checks an `Authorization` header against a token. Undefined when no token is configured.
 * Digests are compared, so the time taken says nothing about the token or its length.
 */
export function bearerCheck(token: string | undefined) {
  if (!token) {
    return undefined;
  }

  const expected = digest(`Bearer ${token}`);

  return (authorization: string | undefined): boolean =>
    timingSafeEqual(digest(authorization ?? ""), expected);
}
