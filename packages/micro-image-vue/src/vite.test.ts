import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import vue from "@vitejs/plugin-vue";
import sharp from "sharp";
import { build, createServer } from "vite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import microImage, { type MicroImageOptions } from "./vite";

let root: string;

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "micro-image-vue-"));
  await sharp({ create: { width: 30, height: 20, channels: 3, background: "#c33" } })
    .jpeg()
    .toFile(join(root, "hero.jpg"));
  await writeFile(
    join(root, "page.vue"),
    `<script setup>
import Image from "@micro-image/vue";
</script>
<template><Image src="./hero.jpg" /></template>`
  );
});

afterAll(() => rm(root, { recursive: true, force: true }));

const config = (options?: MicroImageOptions) => ({
  root,
  configFile: false as const,
  logLevel: "silent" as const,
  plugins: [microImage(options), vue()],
});

describe("the Vite plugin", () => {
  it("gives a bare src the size and URL of its file", async () => {
    await build({
      ...config({ origin: "https://site.example", devOrigin: "http://dev.example" }),
      build: {
        lib: { entry: "page.vue", formats: ["es"], fileName: () => "page.js" },
        rolldownOptions: { external: ["vue", "@micro-image/vue"] },
      },
    });

    const code = await readFile(join(root, "dist/page.js"), "utf8");
    expect(code).toMatch(/width: 30,\s+height: 20/);
    expect(code).toContain("https://site.example");
    expect(code).not.toContain("./hero.jpg");
  });

  it.each([
    ["?macro=true", true],
    ["?raw", false],
    ["?vue&type=template", false],
  ])("treats page.vue%s as a component: %s", (query, isComponent) => {
    const { filter } = microImage().find(({ name }) => name === "@micro-image/vue:rewrite")!
      .transform as { filter: { id: { include: RegExp } } };

    expect(filter.id.include.test(`/app/page.vue${query}`)).toBe(isComponent);
  });

  it("asks for an origin when a build has none", async () => {
    await expect(
      build({ ...config(), build: { rolldownOptions: { input: "page.vue" } } })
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
