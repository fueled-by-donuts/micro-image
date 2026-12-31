import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { NextApiRequest, NextApiResponse } from "next";

/**
 * The pages the comparison figures load, as each tool's own server answered them
 * (apps/docs/versus/README.md). All of them come from here, so every tool has the same
 * server and the same connection.
 */
const recordings = join(process.cwd(), "versus/recordings");

const types: Record<string, string> = {
  avif: "image/avif",
  webp: "image/webp",
  jpg: "image/jpeg",
  js: "text/javascript; charset=utf-8",
  css: "text/css; charset=utf-8",
  html: "text/html; charset=utf-8",
};

const manifests = new Map<string, Promise<Map<string, string>>>();

/** Which stored file answers each address of a page. */
function readManifest(id: string) {
  let manifest = manifests.get(id);
  if (!manifest) {
    manifest = readFile(join(recordings, `${id}.json`), "utf8").then(
      (json) => new Map(Object.entries(JSON.parse(json) as Record<string, string>))
    );
    manifests.set(id, manifest);
    // an unknown name takes no memory
    manifest.catch(() => manifests.delete(id));
  }
  return manifest;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // the address as it was sent: decoded, two of a tool's addresses can be the same
  const [, id, path] = /^\/versus-live\/([a-z-]+)(.*)$/.exec(req.url ?? "") ?? [];
  const stored = id && (await readManifest(id).catch(() => undefined))?.get(path || "/");
  res.setHeader("X-Robots-Tag", "noindex");
  if (!stored) {
    res.status(404).end();
    return;
  }
  res.setHeader("Content-Type", types[stored.slice(stored.lastIndexOf(".") + 1)]);
  // every press of the button has to download the page again
  res.setHeader("Cache-Control", "no-store");
  res.status(200).end(await readFile(join(recordings, "files", stored)));
}
