import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import sharp from "sharp";
import { build, createServer } from "vite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import microImage, { type MicroImageOptions } from "./vite";

let root: string;

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "micro-image-svelte-"));
  await sharp({ create: { width: 30, height: 20, channels: 3, background: "#c33" } })
    .jpeg()
    .toFile(join(root, "hero.jpg"));
  await writeFile(
    join(root, "page.svelte"),
    `<script>\n  import Image from "@micro-image/svelte";\n</script>\n<Image src="./hero.jpg" />`
  );
});

afterAll(() => rm(root, { recursive: true, force: true }));

const config = (options?: MicroImageOptions) => ({
  root,
  configFile: false as const,
  logLevel: "silent" as const,
  plugins: [svelte({ configFile: false }), microImage(options)],
});

describe("the Vite plugin", () => {
  // A framework may load a page again under a query, for the browser's copy.
  it.each(["page.svelte", "page.svelte?split=1"])("reads the image in %s", async (page) => {
    await build({
      ...config({ origin: "https://site.example", devOrigin: "http://dev.example" }),
      build: {
        lib: { entry: join(root, page), formats: ["es"], fileName: () => "page.js" },
        rolldownOptions: { external: [/^svelte/, "@micro-image/svelte"] },
      },
    });

    const code = await readFile(join(root, "dist/page.js"), "utf8");
    expect(code).toMatch(/width: 30,\s+height: 20/);
    expect(code).toContain("https://site.example");
    expect(code).not.toContain("./hero.jpg");
  });

  it("asks for an origin when a build has none", async () => {
    await expect(
      build({ ...config(), build: { rolldownOptions: { input: "page.svelte" } } })
    ).rejects.toThrow("set the `origin` option");
  });

  it("points the proxy at devOrigin in dev, whatever the built site's origin", async () => {
    const server = await createServer({
      ...config({ origin: "https://site.example", devOrigin: "http://host.docker.internal:5173" }),
      server: { middlewareMode: true, ws: false },
    });
    const result = await server.transformRequest("/hero.jpg?micro");
    await server.close();

    expect(result!.code).toContain("http://host.docker.internal:5173");
    expect(result!.code).not.toContain("https://site.example");
  });
});
