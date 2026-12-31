set -e
cd /w
mkdir -p repo/apps/docs/public/bench
for i in 0 1 2 3 4 5 6; do
  cp repo/apps/docs/public/neom-bA32w6lebJg-unsplash.jpg repo/apps/docs/public/bench/large-$i.jpg
  cp repo/apps/docs/public/neom-bA32w6lebJg-unsplash.jpg repo/apps/docs/public/bench/small-$i.jpg
done
for k in webp avif; do
  mkdir app-$k
  cp -r repo/. app-$k/
  cp -r next-$k app-$k/apps/docs/.next
done
sed -i 's|images: { localPatterns|images: { formats: ["image/avif", "image/webp"], localPatterns|' app-avif/apps/docs/next.config.js
cat > origin.mjs <<'E'
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
const serve = (port, root) =>
  createServer((q, r) => {
    const p = root + decodeURI(q.url.split("?")[0]);
    if (!existsSync(p)) return r.writeHead(404).end();
    r.writeHead(200, { "content-type": "image/jpeg" }).end(readFileSync(p));
  }).listen(port, "127.0.0.1");
serve(3101, "/w/repo/apps/docs/public");
serve(3103, "/w/astro/dist");
E
echo APPS-DONE
