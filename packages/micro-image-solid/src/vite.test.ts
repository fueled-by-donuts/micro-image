import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import solid from "@solidjs/vite-plugin";
import sharp from "sharp";
import { build, createServer } from "vite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import microImage, { type MicroImageOptions } from "./vite";

const solidPackages = [/^solid-js/, /^@solidjs\//, "@micro-image/solid"];

let root: string;

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "micro-image-solid-"));
  await sharp({ create: { width: 30, height: 20, channels: 3, background: "#c33" } })
    .jpeg()
    .toFile(join(root, "hero.jpg"));
  await writeFile(
    join(root, "page.tsx"),
    `import Image from "@micro-image/solid";\nexport const Hero = () => <Image src="./hero.jpg" />;`
  );
});

afterAll(() => rm(root, { recursive: true, force: true }));

const config = (options?: MicroImageOptions) => ({
  root,
  configFile: false as const,
  logLevel: "silent" as const,
  plugins: [microImage(options), solid()],
});

describe("the Vite plugin", () => {
  it.each(["before", "after"])("rewrites the JSX when listed %s Solid's plugin", async (place) => {
    const { plugins, ...rest } = config({
      origin: "https://site.example",
      devOrigin: "http://dev.example",
    });
    await build({
      ...rest,
      plugins: place === "before" ? plugins : plugins.toReversed(),
      build: {
        lib: { entry: "page.tsx", formats: ["es"], fileName: () => "page.js" },
        rolldownOptions: { external: solidPackages },
      },
    });

    const code = await readFile(join(root, "dist/page.js"), "utf8");
    expect(code).toMatch(/width: 30,\s+height: 20/);
    expect(code).toContain("https://site.example");
    expect(code).not.toContain("./hero.jpg");
  });

  it("asks for an origin when a build has none", async () => {
    await expect(
      build({
        ...config(),
        build: { rolldownOptions: { input: "page.tsx", external: solidPackages } },
      })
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
