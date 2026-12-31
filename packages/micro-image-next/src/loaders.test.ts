import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { metaModule } from "@micro-image/unplugin";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import jsxLoader from "./jsx-loader";
import type { LoaderContext } from "./loader-context";
import { pitch, type MetaLoaderOptions } from "./meta-loader";

vi.mock("@micro-image/unplugin", async (importOriginal) => {
  const original = await importOriginal<typeof import("@micro-image/unplugin")>();
  return { ...original, metaModule: vi.fn(original.metaModule) };
});

let root: string;

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "micro-image-next-"));
  for (const file of ["hero.jpg", "blocked.jpg"]) {
    await sharp({ create: { width: 30, height: 20, channels: 3, background: "#c33" } })
      .jpeg()
      .toFile(join(root, file));
  }
});

afterAll(() => rm(root, { recursive: true, force: true }));

function runPitch(options: MetaLoaderOptions, file = "hero.jpg") {
  const watched: string[] = [];
  const code = new Promise<string>((resolve, reject) => {
    const context: LoaderContext<MetaLoaderOptions> = {
      resourcePath: join(root, file),
      rootContext: root,
      getOptions: () => options,
      addDependency: (file) => watched.push(file),
      async: () => (error, result) => (error ? reject(error) : resolve(result!)),
      callback: () => {},
    };
    pitch.call(context);
  });
  return { code, watched };
}

describe("the ?micro loader", () => {
  it("reads the size, points src at the asset Next emits, and watches the file", async () => {
    const { code, watched } = runPitch({
      origin: "https://site.example",
      cacheDirectory: "cache",
    });

    expect(await code).toMatch(/^import asset from "\.\/hero\.jpg";/);
    expect(await code).toContain(`new URL(asset.src, "https://site.example").href`);
    expect(await code).toMatch(/width: 30,\s+height: 20,\s+placeholder: "data:image\/webp/);
    expect(watched).toEqual([join(root, "hero.jpg")]);
    expect(await readdir(join(root, "cache"))).toHaveLength(1);
  });

  it("reads the image again when Next blocked sharp's readers in the middle", async () => {
    const { metaModule: read } =
      await vi.importActual<typeof import("@micro-image/unplugin")>("@micro-image/unplugin");
    const readers = { operation: ["VipsForeignLoad"] };
    let failure: unknown;
    vi.mocked(metaModule).mockImplementationOnce(async (options) => {
      sharp.block(readers);
      try {
        return await read(options);
      } catch (error) {
        failure = error;
        throw error;
      } finally {
        sharp.unblock(readers);
      }
    });

    const { code } = runPitch(
      { origin: "https://site.example", cacheDirectory: "blocked" },
      // a file no other test has read, or the answer comes from memory
      "blocked.jpg"
    );

    expect(await code).toContain("width: 30");
    expect(failure).toBeInstanceOf(Error);
  });

  it("reports a file that is not an image", async () => {
    await writeFile(join(root, "broken.jpg"), "not a photo");
    const { code } = runPitch(
      { origin: "https://site.example", cacheDirectory: root },
      "broken.jpg"
    );

    await expect(code).rejects.toThrow("unsupported image format");
  });

  it("asks for an origin rather than emit a src the proxy cannot fetch", async () => {
    const { code } = runPitch({ cacheDirectory: root });

    await expect(code).rejects.toThrow("pass `origin` to withMicroImage");
  });
});

function runJsx(code: string, file = "page.tsx", map?: string) {
  let output: { code?: string; map?: object | string } = {};
  jsxLoader.call(
    {
      resourcePath: `/app/${file}`,
      callback: (_error: unknown, code?: string, map?: object | string) => {
        output = { code, map };
      },
    } as unknown as LoaderContext,
    code,
    map
  );
  return output;
}

describe("the JSX loader", () => {
  it.each([
    "@micro-image/next",
    "@micro-image/next/server",
    "@micro-image/image",
    "@micro-image/react",
  ])("rewrites an Image from %s", (name) => {
    const { code, map } = runJsx(`import Image from "${name}";\n<Image src="./hero.jpg" />;`);

    expect(code).toContain(`import _micro from "./hero.jpg?micro";`);
    expect(code).toContain(`<Image _micro={_micro} />`);
    // webpack's compiler rejects the map as a string
    expect(map).toMatchObject({ version: 3, mappings: expect.stringMatching(/./) });
  });

  it("reads JSX in a .js file, which Next allows", () => {
    const { code } = runJsx(
      `import Image from "@micro-image/next";\n<Image src="./a.jpg" />;`,
      "page.js"
    );

    expect(code).toContain("_micro={_micro}");
  });

  it.each([
    ["next/image", `import Image from "next/image";\n<Image src="./hero.jpg" />;`],
    ["a file it cannot parse", `import Image from "@micro-image/next";\n<Image src="./hero.jpg"`],
  ])("passes %s through untouched, with its map", (_, source) => {
    expect(runJsx(source, "page.tsx", "{}")).toEqual({ code: source, map: "{}" });
  });
});
