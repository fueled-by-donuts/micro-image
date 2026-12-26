// What the adapters add to a production build, over N distinct photos on one page.
//   node build-cost.mjs <next-app> <astro-app> [photos] [rounds]
// Each app is one `node examples/run.mjs <name> --dir <app>` left behind. CPU seconds
// (user + system), because wall time on a shared machine measures the neighbours.
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, renameSync, existsSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const [nextApp, astroApp, photos = "100", rounds = "3"] = process.argv.slice(2);
const count = Number(photos);
const each = (line) => Array.from({ length: count }, (_, i) => line(i)).join("\n");

const apps = {
  next: {
    dir: resolve(nextApp),
    images: "app/bench",
    source: "app/hero.jpg",
    page: "app/page.tsx",
    output: ".next",
    variants: {
      turbopack: ["next", "build"],
      webpack: ["next", "build", "--webpack"],
    },
    pages: {
      static: `${each((i) => `import p${i} from "./bench/${i}.jpg";`)}
export default function Page() { return <>${each((i) => `<img src={p${i}.src} width={p${i}.width} height={p${i}.height} alt="" />`)}</>; }`,
      micro: `import Image from "@micro-image/next";
export default function Page() { return <>${each((i) => `<Image src="./bench/${i}.jpg" alt="" />`)}</>; }`,
    },
  },
  astro: {
    dir: resolve(astroApp),
    images: "src/images/bench",
    source: "src/images/hero.jpg",
    page: "src/pages/index.astro",
    output: "dist",
    cache: "node_modules/.vite/micro-image",
    variants: { vite: ["astro", "build"] },
    pages: {
      static: `---\n${each((i) => `import p${i} from "../images/bench/${i}.jpg";`)}\n---
${each((i) => `<img src={p${i}.src} width={p${i}.width} height={p${i}.height} alt="" />`)}`,
      micro: `---\nimport { Image } from "@micro-image/astro/components";\n---
${each((i) => `<Image src="../images/bench/${i}.jpg" alt="" />`)}`,
    },
  },
};

let trashed = 0;
// Beside the app, not in it: a build would read an old output directory it can see.
const setAside = (app, path) =>
  existsSync(join(app.dir, path)) &&
  renameSync(join(app.dir, path), `${app.dir}-old-${process.pid}-${trashed++}`);

function build(app, command) {
  const start = performance.now();
  const { status, stderr, stdout } = spawnSync("/usr/bin/time", ["-p", "npx", ...command], {
    cwd: app.dir,
    encoding: "utf8",
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1", SITE_ORIGIN: "https://site.example" },
  });
  if (status !== 0) throw new Error(`${command.join(" ")}\n${stdout}\n${stderr}`);
  const seconds = (key) => Number(stderr.match(new RegExp(`^${key}\\s+([\\d.]+)`, "m"))[1]);
  return { cpu: seconds("user") + seconds("sys"), wall: (performance.now() - start) / 1000 };
}

const median = (values) => values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)];
const results = {};
for (const [name, app] of Object.entries(apps)) {
  mkdirSync(join(app.dir, app.images), { recursive: true });
  const photo = readFileSync(join(app.dir, app.source));
  for (let i = 0; i < count; i++) {
    // Bytes after the end-of-image marker change the hash and nothing a decoder reads.
    writeFileSync(
      join(app.dir, app.images, `${i}.jpg`),
      Buffer.concat([photo, Buffer.from(String(i))])
    );
  }
  const page = readFileSync(join(app.dir, app.page));
  try {
    for (let round = 0; round < Number(rounds); round++) {
      for (const [variant, command] of Object.entries(app.variants)) {
        for (const [kind, source] of Object.entries(app.pages)) {
          writeFileSync(join(app.dir, app.page), source);
          setAside(app, app.output);
          if (app.cache) setAside(app, app.cache);
          for (const run of ["cold", "warm"]) {
            const key = `${name} ${variant} ${run} ${kind}`;
            (results[key] ??= []).push(build(app, command));
          }
        }
      }
    }
  } finally {
    writeFileSync(join(app.dir, app.page), page);
  }
}
for (const [key, runs] of Object.entries(results)) {
  console.log(
    `${key.padEnd(30)} cpu ${median(runs.map((run) => run.cpu)).toFixed(2)} s   wall ${median(runs.map((run) => run.wall)).toFixed(2)} s   (${runs.map((run) => run.cpu.toFixed(1)).join(", ")})`
  );
}
