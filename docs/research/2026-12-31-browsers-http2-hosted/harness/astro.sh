set -e
mkdir -p /w/astro/src/pages /w/astro/src/images && cd /w/astro
echo '{"name":"rivals-astro","private":true,"type":"module"}' > package.json
npm i --silent astro@7.5.5 @micro-image/astro@0.0.8 sharp
cp /w/repo/apps/docs/public/neom-bA32w6lebJg-unsplash.jpg src/images/hero.jpg
cat > astro.config.mjs <<'E'
import microImage from "@micro-image/astro";
import { defineConfig } from "astro/config";
export default defineConfig({
  site: "http://127.0.0.1:3103",
  integrations: [microImage({ cacheProxyUrl: "http://front.invalid/cache" })],
});
E
cat > pages.cjs <<'E'
const fs = require("fs");
const layouts = {
  full: { box: "width:100vw", sizes: "100vw" },
  column: { box: "width:min(768px, calc(100vw - 32px));margin:0 auto", sizes: "(min-width: 800px) 768px, calc(100vw - 32px)", max: 768 },
  grid: { box: "width:calc((min(1280px, calc(100vw - 32px)) - 16px) / 2);margin:0 16px", sizes: "(min-width: 1312px) 632px, calc(50vw - 24px)", max: 632 },
  thumb: { box: "width:240px", sizes: "240px", max: 240 },
};
for (const [name, l] of Object.entries(layouts)) {
  const dims = l.max ? `layout="constrained" width={${l.max}} height={${Math.round((l.max * 3948) / 5272)}}` : `layout="full-width"`;
  const kinds = {
    micro: [`import { Image } from "@micro-image/astro/components";`, `<Image src="../images/hero.jpg" alt="" loading="eager" sizes="${l.sizes}" />`],
    webp: [`import { Image } from "astro:assets"; import hero from "../images/hero.jpg";`, `<Image src={hero} alt="" priority ${dims} sizes="${l.sizes}" />`],
    avif: [`import { Picture } from "astro:assets"; import hero from "../images/hero.jpg";`, `<Picture src={hero} alt="" formats={["avif","webp"]} priority ${dims} sizes="${l.sizes}" />`],
  };
  for (const [k, [imp, tag]] of Object.entries(kinds))
    fs.writeFileSync(`src/pages/${name}-${k}.astro`, `---\n${imp}\n---\n<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>b</title><style>body{margin:0}</style></head><body><div data-bench-index="0" style="${l.box}">${tag}</div></body></html>\n`);
}
E
node pages.cjs
npx astro build 2>&1 | tail -4
for k in micro webp avif; do echo "== $k"; grep -oE '<(img|picture).*' dist/column-$k/index.html | cut -c1-900; done
