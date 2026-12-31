import { copyFile, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { build, createServer, type UserConfig } from "vite";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import microImage from "./vite";

let root: string;

/** A 300×200 photo-sized source, and a transparent one small enough that Vite would inline it. */
beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "micro-image-plugin-"));
  const gradient = Buffer.alloc(300 * 200 * 3, 0).map((_, i) => (i * 7) % 256);
  await sharp(gradient, { raw: { width: 300, height: 200, channels: 3 } })
    .jpeg({ quality: 80 })
    .toFile(join(root, "hero.jpg"));
  await sharp({ create: { width: 8, height: 4, channels: 4, background: "#c330" } })
    .png()
    .toFile(join(root, "tiny.png"));
  await writeFile(
    join(root, "main.js"),
    [
      `import hero from "./hero.jpg?micro";`,
      `import tiny from "./tiny.png?micro";`,
      `export { hero, tiny };`,
    ].join("\n")
  );
});

afterAll(async () => {
  await rm(root, { recursive: true, force: true });
});

const buildLibrary = (origin?: string, config: UserConfig = {}) =>
  build({
    ...config,
    root,
    logLevel: "silent",
    plugins: [microImage({ origin })],
    build: {
      write: true,
      outDir: "dist",
      emptyOutDir: true,
      // An app build, not library mode: library mode inlines every asset.
      rollupOptions: {
        input: join(root, "main.js"),
        preserveEntrySignatures: "strict",
        output: { entryFileNames: "main.js" },
      },
    },
  });

describe("vite build", () => {
  it("exports the intrinsic size, an inline placeholder and an absolute emitted src", async () => {
    await buildLibrary("https://example.com");
    const { hero } = await import(join(root, "dist", "main.js"));

    expect(hero.width).toBe(300);
    expect(hero.height).toBe(200);
    expect(hero.placeholder).toMatch(/^data:image\/webp;base64,/);
    expect(hero.src).toMatch(/^https:\/\/example\.com\/assets\/hero-[\w-]+\.jpg$/);

    const emitted = await readdir(join(root, "dist", "assets"));
    expect(emitted).toContain(hero.src.split("/").pop());
  });

  it("emits a file even for a source under the inline limit, because the proxy cannot fetch a data URI", async () => {
    await buildLibrary("https://example.com");
    const { tiny } = await import(join(root, "dist", "main.js") + "?tiny");

    expect(tiny.src).toMatch(/^https:\/\/example\.com\/assets\/tiny-[\w-]+\.png$/);
    expect([tiny.width, tiny.height]).toEqual([8, 4]);
  });

  it("names the origin with a relative base too, wherever the page is opened", async () => {
    await buildLibrary("https://example.com", { base: "./" });
    // The browser resolves the asset against the script's own address.
    const code = (await readFile(join(root, "dist", "main.js"), "utf8")).replaceAll(
      "import.meta.url",
      "globalThis.scriptUrl"
    );
    const heroSrc = async (page: string, script: string) => {
      vi.stubGlobal("location", new URL(page));
      vi.stubGlobal("scriptUrl", script);
      const file = join(root, "dist", `${new URL(script).host.replace(":", "-")}.js`);
      await writeFile(file, code);
      const { hero } = await import(file);
      vi.unstubAllGlobals();
      return hero.src;
    };

    expect(await heroSrc("http://localhost:4173/a/b", "http://localhost:4173/main.js")).toMatch(
      /^https:\/\/example\.com\/assets\/hero-/
    );
    expect(await heroSrc("https://example.com/", "https://cdn.example/main.js")).toMatch(
      /^https:\/\/cdn\.example\/assets\/hero-/
    );
  });

  it("keeps transparency in the placeholder instead of flattening it onto black", async () => {
    await buildLibrary("https://example.com");
    const { tiny } = await import(join(root, "dist", "main.js") + "?alpha");
    const bytes = Buffer.from(tiny.placeholder.split(",")[1], "base64");

    const { channels, hasAlpha } = await sharp(bytes).metadata();
    expect(hasAlpha).toBe(true);
    expect(channels).toBe(4);
  });

  it("keeps what it read in Vite's cache directory, outside the output", async () => {
    await buildLibrary("https://example.com");

    // no package.json above `root`, so Vite puts its cache in `.vite`
    const entries = await readdir(join(root, ".vite", "micro-image"));
    expect(entries).toHaveLength(2);
  });

  it("keeps the origin when the browser resolves the file against the page's own address", async () => {
    // What Nuxt does in the browser's build.
    await buildLibrary("https://example.com", {
      experimental: { renderBuiltUrl: () => ({ relative: true }) },
    });
    const built = await readFile(join(root, "dist", "main.js"), "utf8");
    expect(built).toContain("import.meta.url");
    const onPreview = join(root, "dist", "preview.mjs");
    await writeFile(
      onPreview,
      built.replaceAll("import.meta.url", `"https://preview.example/main.js"`)
    );

    vi.stubGlobal("location", new URL("https://preview.example/page"));
    try {
      const { hero } = await import(onPreview);
      expect(hero.src).toMatch(/^https:\/\/example\.com\/assets\/hero-[\w-]+\.jpg$/);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  describe("what the manifest says a script needs", () => {
    const assetsOf = async (files: Record<string, string>, config: UserConfig["build"] = {}) => {
      for (const [name, code] of Object.entries(files)) await writeFile(join(root, name), code);
      const pages = Object.keys(files).filter((name) => name.startsWith("page"));
      await build({
        root,
        logLevel: "silent",
        plugins: [microImage({ origin: "https://example.com" })],
        build: {
          outDir: "dist-manifest",
          manifest: true,
          rollupOptions: { input: pages.map((page) => join(root, page)) },
          ...config,
        },
      });
      const file = join(root, "dist-manifest", ".vite", "manifest.json");
      const manifest = JSON.parse(await readFile(file, "utf8"));
      return pages.map((page) => manifest[page].assets ?? []);
    };
    const read = `import hero from "./hero.jpg?micro"; console.log(hero);`;
    const original = [expect.stringMatching(/^assets\/hero-/)];

    it("leaves out an original only the proxy reads, so a framework doesn't preload it", async () => {
      expect(await assetsOf({ "page.js": read })).toEqual([[]]);
    });

    it("leaves out two copies of one photo, which share a file", async () => {
      await copyFile(join(root, "hero.jpg"), join(root, "copy.jpg"));
      const both = `${read} import copy from "./copy.jpg?micro"; console.log(copy);`;
      expect(await assetsOf({ "page.js": both })).toEqual([[]]);
    });

    it.each([
      ["a plain import", `import url from "./hero.jpg"; console.log(url);`],
      ["the import the plugin writes", `import url from "./hero.jpg?no-inline"; console.log(url);`],
      ["new URL()", `console.log(new URL("./hero.jpg", import.meta.url).href);`],
      ["its stylesheet", `import "./hero.css";`],
    ])("keeps an original the page also shows through %s", async (_, show) => {
      const files = {
        "hero.css": "body { background: url(./hero.jpg) }",
        "page.js": `${read} ${show}`,
      };
      expect(await assetsOf(files)).toEqual([original]);
      expect(await assetsOf(files, { cssCodeSplit: false })).toEqual([original]);
    });

    it("keeps an original loaded on demand", async () => {
      await assetsOf({
        "page.js": `${read} import("./hero.jpg").then(console.log);`,
      });
      const file = join(root, "dist-manifest", ".vite", "manifest.json");
      const manifest = JSON.parse(await readFile(file, "utf8"));
      expect(manifest["hero.jpg"].assets).toEqual(original);
    });

    it("leaves an original out of one page when another page shows it", async () => {
      const show = `import url from "./hero.jpg"; console.log(url);`;
      expect(await assetsOf({ "page-a.js": read, "page-b.js": show })).toEqual([[], original]);
    });

    it("keeps every original in a server's build, whose list Astro copies files from", async () => {
      expect(await assetsOf({ "page.js": read }, { ssr: true })).toEqual([original]);
    });
  });

  it("refuses to build without an origin rather than emit a src the proxy cannot fetch", async () => {
    await expect(buildLibrary()).rejects.toThrow(/set the `origin` option/);
  });
});

describe("vite dev", () => {
  it("serves src from the dev server's own URL, and that URL returns the source bytes", async () => {
    const server = await createServer({
      root,
      logLevel: "silent",
      plugins: [microImage()],
      server: { port: 0, host: "127.0.0.1" },
    });
    await server.listen();
    try {
      const { default: hero } = await server.ssrLoadModule("/hero.jpg?micro");
      expect(hero.src).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/hero\.jpg/);

      const response = await fetch(hero.src);
      expect(response.ok).toBe(true);
      const served = Buffer.from(await response.arrayBuffer());
      expect(served.equals(await readFile(join(root, "hero.jpg")))).toBe(true);
    } finally {
      await server.close();
    }
  });

  it("asks for an origin when the dev server has no URL of its own", async () => {
    const server = await createServer({
      root,
      logLevel: "silent",
      plugins: [microImage()],
      server: { middlewareMode: true },
    });
    try {
      await expect(server.ssrLoadModule("/hero.jpg?micro")).rejects.toThrow("no URL of its own");
    } finally {
      await server.close();
    }
  });
});
