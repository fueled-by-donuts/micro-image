import type { NextApiRequest, NextApiResponse } from "next";
import {
  createUpstream,
  parseTrustedOrigins,
  toUpstreamError,
  UpstreamError,
} from "micro-image-cache/src/upstream-guard";

/**
 * The page can ask for the size of any image a visitor types in, so this fetches
 * through the proxy's guard, which refuses private addresses. The site's own
 * services are exempt: in development they are on localhost.
 */
const upstream = createUpstream({
  trustedOrigins: parseTrustedOrigins([
    process.env.NEXT_PUBLIC_DOCS_URL ?? "",
    process.env.NEXT_PUBLIC_IMAGE_PROXY_URL ?? "",
    process.env.NEXT_PUBLIC_IMGPROXY_URL ?? "",
  ]),
  timeoutMs: 15_000,
  maxBytes: 0,
});

/** Reads a url's content-length without downloading its body. */
async function fetchContentLength(url: string): Promise<number> {
  const headers = await upstream.headers(url);
  return Number(headers["content-length"] ?? null);
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === "GET") {
    const { originalSrc, currentSrc } = req.query;

    if (typeof originalSrc !== "string" || typeof currentSrc !== "string") {
      res.status(400).json({ error: "originalSrc and currentSrc are required" });
      return;
    }

    try {
      // both before either is fetched, so a refusal never sends half the requests
      upstream.check(originalSrc);
      upstream.check(currentSrc);

      const [originalContentLength, processedContentLength] = await Promise.all([
        fetchContentLength(originalSrc),
        fetchContentLength(currentSrc),
      ]);

      res.status(200).json({
        original: { src: originalSrc, contentLength: originalContentLength },
        processed: { src: currentSrc, contentLength: processedContentLength },
      });
    } catch (error) {
      const { status, clientMessage } =
        error instanceof UpstreamError ? error : toUpstreamError(error);
      res.status(status).json({ error: clientMessage });
    }
  }
}
