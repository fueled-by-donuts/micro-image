// Makes every file that next/image can be asked for, with Next.js's own optimizer.
// The Dockerfile runs it, so the site only ever sends finished files: making the
// largest ones takes more memory than the container is allowed.
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { setTimeout as wait } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const app = new URL("../", import.meta.url);
const { config } = JSON.parse(
  readFileSync(new URL(".next/required-server-files.json", app), "utf8")
);
const { deviceSizes, imageSizes, qualities, localPatterns } = config.images;
// a pattern with a wildcard is for photos that only the benchmark has
const photos = localPatterns.map(({ pathname }) => pathname).filter((path) => !path.includes("*"));

const origin = "http://127.0.0.1:3999";
const server = spawn(process.execPath, [fileURLToPath(new URL("server.js", app))], {
  env: { ...process.env, PORT: "3999", HOSTNAME: "127.0.0.1" },
  stdio: ["ignore", "ignore", "inherit"],
});

async function ready() {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (await fetch(origin).catch(() => null)) return;
    await wait(200);
  }
  throw new Error("the site did not start");
}

/** How the server answered: made now (MISS), or already there (HIT). */
async function ask(url, accept) {
  const response = await fetch(origin + url, { headers: { Accept: accept } });
  await response.arrayBuffer();
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response.headers.get("x-nextjs-cache");
}

try {
  await ready();
  const requests = photos.flatMap((photo) =>
    [...imageSizes, ...deviceSizes].flatMap((width) =>
      qualities.flatMap((quality) =>
        ["image/webp,*/*", "*/*"].map((accept) => [
          `/_next/image?url=${encodeURIComponent(photo)}&w=${width}&q=${quality}`,
          accept,
        ])
      )
    )
  );
  for (const request of requests) await ask(...request);
  // it writes a file after it has sent it
  await wait(500);
  for (const request of requests) {
    const cache = await ask(...request);
    if (cache !== "HIT") throw new Error(`${request[0]} was not kept: ${cache}`);
  }
  console.log(`made ${requests.length} files`);
} finally {
  server.kill();
}
