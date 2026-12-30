import type { NextApiRequest, NextApiResponse } from "next";
import { withoutRun } from "../../live/model";
import { renderLivePage } from "../../live/page";

/** The proxy keeps a file for much longer. */
const hour = 3_600_000;
/** Making a file takes a processor, and the site's readers need those too. */
const atOnce = 3;

/** Every file the page can ask the proxy for, on any screen. */
function files(): string[] {
  const page = renderLivePage("micro-image", "0");
  const urls = Array.from(page.matchAll(/https?:[^\s",]+(?= \d+w)/g), ([url]) =>
    withoutRun(url.replaceAll("&amp;", "&"))
  );
  return [...new Set(urls)];
}

async function warm(accept: string) {
  const left = files();
  const work = async () => {
    for (let url = left.shift(); url; url = left.shift()) {
      const response = await fetch(url, {
        headers: { Accept: accept },
        redirect: "error",
        signal: AbortSignal.timeout(30_000),
      });
      await response.body?.cancel();
      if (!response.ok) throw new Error(`${url} answered ${response.status}`);
    }
  };
  await Promise.all(Array.from({ length: atOnce }, work));
}

const warmed = new Map<string, { at: number; work: Promise<void> }>();

/**
 * Has the proxy make its files before the figure times a download, so that the first
 * reader of the day doesn't time an encoder. next/image's files were made with the site.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const avif = req.query.format === "avif";
  const accept = avif ? "image/avif,image/webp,*/*" : "image/webp,*/*";
  let entry = warmed.get(accept);
  if (!entry || Date.now() - entry.at > hour) {
    entry = { at: Date.now(), work: warm(accept) };
    warmed.set(accept, entry);
  }
  try {
    await entry.work;
    res.status(204).end();
  } catch {
    warmed.delete(accept);
    res.status(502).json({ error: "the photos are not ready" });
  }
}
