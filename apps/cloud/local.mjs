// Runs the whole service on this machine: the real proxy, and the Worker in Cloudflare's runtime.
// No account is used. Build the proxy first: `npm run build -w micro-image-cache`.
//   npm run start:local -w micro-image-cloud -- https://www.example.com [more image origins]
import { spawn } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { createTestHarness } from "wrangler";

const sources = process.argv.slice(2).map((source) => new URL(source).origin);

if (sources.length === 0) {
  console.error("Name the sites whose images it may serve, such as https://www.example.com");
  process.exit(1);
}

const proxyPort = process.env.PROXY_PORT ?? "3090";
const proxy = spawn(
  process.execPath,
  [fileURLToPath(new URL("../cache/dist/index.js", import.meta.url))],
  {
    env: {
      ...process.env,
      PORT: proxyPort,
      ALLOWED_IMAGE_ORIGINS: "*",
      ACCESS_TOKEN: "local-access",
      CLEAR_TOKEN: "local-clear",
    },
    stdio: ["ignore", "ignore", "inherit"],
  }
);
process.on("exit", () => proxy.kill());

const worker = createTestHarness({
  root: import.meta.dirname,
  workers: [
    {
      configPath: "./wrangler.jsonc",
      vars: {
        PROXY_URL: `http://localhost:${proxyPort}`,
        SITES: [
          {
            id: "local",
            hosts: ["localhost", "127.0.0.1"],
            sources,
            monthlyLoads: 1_000_000,
            monthlyNewImages: 100_000,
          },
        ],
      },
      secrets: {
        ADMIN_TOKEN: "local-admin",
        PROXY_ACCESS_TOKEN: "local-access",
        PROXY_CLEAR_TOKEN: "local-clear",
      },
    },
  ],
});

const { url } = await worker.listen();
console.log(`image address: ${new URL("/cache", url)}`);
console.log(`usage:         curl -H 'Authorization: Bearer local-admin' ${new URL("/usage", url)}`);

await Promise.race([once(process, "SIGINT"), once(process, "SIGTERM"), once(proxy, "exit")]);
await worker.close();
process.exit();
