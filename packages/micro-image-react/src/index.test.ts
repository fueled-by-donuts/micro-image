import { copyFile, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const nextWindow = { next: { version: "16.2.12" } };

describe("the warning in a Next.js app", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

  beforeEach(() => {
    vi.resetModules();
    warn.mockClear();
    vi.stubEnv("NODE_ENV", "development");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("names the package to use, once per page load", async () => {
    vi.stubGlobal("window", nextWindow);
    await import("./index");
    await import("./index");

    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('Use "@micro-image/next" instead'));
  });

  it("stays quiet when withMicroImage() reads this package's images", async () => {
    vi.stubGlobal("window", nextWindow);
    vi.stubEnv("MICRO_IMAGE_PLUGIN", "next");
    await import("./index");

    expect(warn).not.toHaveBeenCalled();
  });

  it.each([
    ["a Vite app", {}],
    ['a page with an element whose id is "next"', { next: { id: "next" } }],
    ["the server", undefined],
  ])("stays quiet in %s", async (_, window) => {
    vi.stubGlobal("window", window);
    await import("./index");

    expect(warn).not.toHaveBeenCalled();
  });

  it("stays quiet for @micro-image/image, which Next.js apps may use", async () => {
    vi.stubGlobal("window", nextWindow);
    await import("@micro-image/image");

    expect(warn).not.toHaveBeenCalled();
  });
});

describe("the warning in a bundle", () => {
  let root: string;

  // The package as npm installs it, with its real `sideEffects`.
  beforeAll(async () => {
    root = await realpath(await mkdtemp(join(tmpdir(), "micro-image-react-")));
    const installed = join(root, "node_modules/@micro-image/react");
    await mkdir(join(installed, "dist"), { recursive: true });
    const source = (path: string) => fileURLToPath(new URL(path, import.meta.url));
    await copyFile(source("../package.json"), join(installed, "package.json"));
    await writeFile(
      join(installed, "dist/index.mjs"),
      stripTypeScriptTypes(await readFile(source("./index.ts"), "utf8"))
    );
    await writeFile(
      join(root, "app.js"),
      `import Image from "@micro-image/react";\nconsole.log(Image);`
    );
  });

  afterAll(() => rm(root, { recursive: true, force: true }));

  async function bundleForProduction() {
    await build({
      root,
      configFile: false,
      logLevel: "silent",
      define: { "process.env.NODE_ENV": '"production"' },
      build: {
        lib: { entry: "app.js", formats: ["es"], fileName: () => "app.js" },
        rolldownOptions: { external: ["@micro-image/image"] },
      },
    });
    return readFile(join(root, "dist/app.js"), "utf8");
  }

  // webpack and Turbopack otherwise go straight to @micro-image/image, and never run this module.
  // Vite's bundler runs it either way, so a build here would not notice.
  it("is in a module that package.json marks as having side effects", async () => {
    const { exports, sideEffects } = JSON.parse(
      await readFile(join(root, "node_modules/@micro-image/react/package.json"), "utf8")
    );

    expect(sideEffects).toContain(exports["."].default);
  });

  it("leaves no trace in production", async () => {
    const code = await bundleForProduction();

    expect(code).toContain("@micro-image/image");
    expect(code).not.toMatch(/micro-image\/next|MICRO_IMAGE_PLUGIN|console\.warn/);
  });
});
