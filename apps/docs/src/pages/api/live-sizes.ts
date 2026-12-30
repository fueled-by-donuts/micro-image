import type { NextApiRequest, NextApiResponse } from "next";
import { livePhotos, servers } from "../../live/model";

const formats = ["avif", "webp"];

/** The bytes in the file a browser gets for `url`, when it can decode `format`. */
async function sizeOf(url: string, format: string): Promise<number> {
  const accept = format === "avif" ? "image/avif,image/webp,*/*" : "image/webp,*/*";
  const response = await fetch(url, {
    headers: { Accept: accept },
    redirect: "error",
    signal: AbortSignal.timeout(15_000),
  });
  await response.body?.cancel();
  const length = Number(response.headers.get("content-length"));
  if (!response.ok || !length) throw new Error(`${url} answered ${response.status}`);
  return length;
}

/**
 * The size of each `url` on the proxy. The page can't read it, because browsers hide the
 * size of a file from another origin.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { url = [], format } = req.query;
  const urls = [url].flat();
  const allowed = urls.every((one) => one.startsWith(servers.proxy));
  if (!allowed || !urls.length || urls.length > livePhotos || !formats.includes(String(format))) {
    res.status(400).json({ error: "url and format are required" });
    return;
  }
  try {
    res.status(200).json(await Promise.all(urls.map((one) => sizeOf(one, String(format)))));
  } catch {
    res.status(502).json({ error: "a photo's size could not be read" });
  }
}
