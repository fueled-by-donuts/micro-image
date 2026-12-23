import { chmod, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let root: string;
let cacheDirectory: string;
let file: string;

/** Every sharp pipeline started since the last `freshProcess`, by the real sharp. */
const sharpCalls = vi.fn();

vi.mock("sharp", async (importOriginal) => {
  const original = await importOriginal<{ default: typeof sharp }>();
  const counted = (...args: Parameters<typeof sharp>) => {
    sharpCalls();
    return original.default(...args);
  };
  return { default: Object.assign(counted, original.default) };
});

/** `meta.ts` with an empty in-memory cache, as the next build would start. */
async function freshProcess() {
  vi.resetModules();
  const { readSourceMeta } = await import("./meta");
  sharpCalls.mockClear();
  return readSourceMeta;
}

const writeImage = (background: string, width = 40) =>
  sharp({ create: { width, height: 20, channels: 3, background } })
    .png()
    .toBuffer()
    .then((bytes) => writeFile(file, bytes));

const entries = () => readdir(cacheDirectory);

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "micro-image-meta-"));
  cacheDirectory = join(root, "cache", "micro-image");
  file = join(root, "hero.png");
  await writeImage("#c33");
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

describe("the disk cache", () => {
  it("gives a second build the same result without decoding the image", async () => {
    const first = await (await freshProcess())(file, cacheDirectory);
    expect(sharpCalls).toHaveBeenCalled();

    const second = await (await freshProcess())(file, cacheDirectory);

    expect(second).toEqual(first);
    expect(sharpCalls).not.toHaveBeenCalled();
  });

  it("reads the image again once its bytes change", async () => {
    await (
      await freshProcess()
    )(file, cacheDirectory);
    await writeImage("#33c", 60);

    const meta = await (await freshProcess())(file, cacheDirectory);

    expect(meta.width).toBe(60);
    expect(await entries()).toHaveLength(2);
  });

  it("does not reuse an entry from another sharp or codec version", async () => {
    await (
      await freshProcess()
    )(file, cacheDirectory);

    const readSourceMeta = await freshProcess();
    const { default: loaded } = await import("sharp");
    loaded.versions = { ...loaded.versions, webp: "0.0.0" };
    await readSourceMeta(file, cacheDirectory);

    expect(sharpCalls).toHaveBeenCalled();
    expect(await entries()).toHaveLength(2);
  });

  it.each([
    ["empty", () => ""],
    ["cut short", (entry: string) => entry.slice(0, -10)],
    ["changed in one digit", (entry: string) => entry.replace('"width":40', '"width":41')],
    ["not an entry at all", () => "\u0000\n{"],
  ])("computes the result again, and repairs the entry, when it is %s", async (_, damage) => {
    const expected = await (await freshProcess())(file, cacheDirectory);
    const path = join(cacheDirectory, (await entries())[0]);
    const intact = await readFile(path, "utf8");
    expect(damage(intact)).not.toBe(intact);
    await writeFile(path, damage(intact));

    expect(await (await freshProcess())(file, cacheDirectory)).toEqual(expected);
    expect(await readFile(path, "utf8")).toBe(intact);
  });

  it("still returns the result when the directory cannot be created", async () => {
    await writeFile(join(root, "cache"), "a file where the directory should go");

    const meta = await (await freshProcess())(file, cacheDirectory);

    expect(meta.width).toBe(40);
  });

  // root ignores permission bits
  it.skipIf(process.getuid?.() === 0)("still returns the result when it is read-only", async () => {
    await mkdir(cacheDirectory, { recursive: true });
    await chmod(cacheDirectory, 0o500);

    const meta = await (await freshProcess())(file, cacheDirectory);

    expect(meta.width).toBe(40);
    expect(await entries()).toEqual([]);
  });

  it("leaves one whole entry when builds write it at the same time", async () => {
    const builds = [];
    for (let i = 0; i < 8; i++) builds.push(await freshProcess());

    const results = await Promise.all(builds.map((read) => read(file, cacheDirectory)));

    for (const result of results) expect(result).toEqual(results[0]);
    expect(await entries()).toEqual([expect.stringMatching(/^[0-9a-f]{64}\.json$/)]);
  });

  it("does not store a failure", async () => {
    await writeFile(file, "not an image");

    await expect((await freshProcess())(file, cacheDirectory)).rejects.toThrow("unsupported image");
    await writeImage("#c33");

    expect((await (await freshProcess())(file, cacheDirectory)).width).toBe(40);
  });
});
