import type { NextApiRequest, NextApiResponse } from "next";

/**
 * Reads a url's content-length without downloading its body.
 *
 * A HEAD would do it too, but some origins refuse the method (picsum answers
 * 405) and the retry costs a round trip.
 */
async function fetchContentLength(url: string): Promise<number> {
  const response = await fetch(url);
  // an unread body keeps downloading in the background until it is cancelled
  await response.body?.cancel();
  return Number(response.headers.get("content-length"));
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === "GET") {
    const [originalContentLength, processedContentLength] = await Promise.all([
      fetchContentLength(req.query.originalSrc as string),
      fetchContentLength(req.query.currentSrc as string),
    ]);

    res.status(200).json({
      original: {
        src: req.query.originalSrc,
        contentLength: originalContentLength,
      },
      processed: {
        src: req.query.currentSrc,
        contentLength: processedContentLength,
      },
    });
  }
}
