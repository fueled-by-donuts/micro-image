// The JavaScript one page asks for: with no image, with ours, and with next/image.
//   node client-bytes.mjs <next-app>
// The app is one `node examples/run.mjs next --dir <app>` left behind. Its pages are replaced.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { gzipSync } from "node:zlib";

const app = resolve(process.argv[2]);
const layout = (open = "", close = "", head = "") =>
  `${head}\nexport default ({ children }: any) => <html><body>${open}{children}${close}</body></html>;`;
const variants = {
  "no image": [layout(), "export default () => <p>hi</p>;"],
  "@micro-image/next": [
    layout(
      '<ImageCacheProvider cacheProxyUrl="https://i.example/cache">',
      "</ImageCacheProvider>",
      'import { ImageCacheProvider } from "@micro-image/next";'
    ),
    'import Image from "@micro-image/next";\nexport default () => <Image src="./hero.jpg" alt="" />;',
  ],
  "next/image": [
    layout(),
    'import Image from "next/image";\nimport hero from "./hero.jpg";\nexport default () => <Image src={hero} alt="" />;',
  ],
};

rmSync(join(app, "app/counter.tsx"), { force: true });
let run = 0;
for (const bundler of ["--turbopack", "--webpack"]) {
  for (const [name, [layoutSource, pageSource]] of Object.entries(variants)) {
    writeFileSync(join(app, "app/layout.tsx"), layoutSource);
    writeFileSync(join(app, "app/page.tsx"), pageSource);
    const output = join(app, ".next");
    if (existsSync(output)) renameSync(output, `${app}-old-${process.pid}-${run++}`);
    const { status, stderr, stdout } = spawnSync("npx", ["next", "build", bundler], {
      cwd: app,
      encoding: "utf8",
      env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1", SITE_ORIGIN: "https://site.example" },
    });
    if (status !== 0) throw new Error(`${stdout}\n${stderr}`);
    const html = readFileSync(join(output, "server/app/index.html"), "utf8");
    const scripts = new Set(
      [...html.matchAll(/<script src="\/_next\/([^"?]+\.js)/g)].map((match) => match[1])
    );
    const bytes = [...scripts].reduce(
      (sum, file) => sum + gzipSync(readFileSync(join(output, file))).length,
      0
    );
    console.log(
      `${bundler.slice(2).padEnd(10)} ${name.padEnd(18)} ${(bytes / 1000).toFixed(1)} kB gzip`
    );
  }
}
