import sharp from "sharp";
import { describe, it, expect } from "vitest";
import { dropUnusedScans } from "./jpeg-scans";
import { compress, maxHeight } from "./server";
import { makeJpeg } from "./test-helpers";

type Subsampling = "4:2:0" | "4:4:4";

interface FixtureOptions {
  width?: number;
  height?: number;
  progressive?: boolean;
  chromaSubsampling?: Subsampling;
  space?: "srgb" | "b-w" | "cmyk";
}

/**
 * Detail at every frequency plus a gradient, so a decode that lost or smoothed
 * coefficients cannot come out equal by luck.
 */
async function photoLike(options: FixtureOptions = {}): Promise<Buffer> {
  const { width = 2000, height = 1000, space = "srgb" } = options;
  const data = Buffer.alloc(width * height * 3);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 3;
      const wave = 40 * Math.sin(x / 7) * Math.cos(y / 11);
      const grain = ((x * 7919 + y * 104729) % 61) - 30;
      data[i] = 128 + (x / width) * 60 + wave + grain;
      data[i + 1] = 90 + (y / height) * 80 - wave + grain;
      data[i + 2] = 120 + wave;
    }
  }

  return sharp(data, { raw: { width, height, channels: 3 } })
    .toColourspace(space)
    .jpeg({
      quality: 88,
      progressive: options.progressive ?? true,
      chromaSubsampling: options.chromaSubsampling ?? "4:2:0",
    })
    .toBuffer();
}

const box = (width: number) => ({ width, height: maxHeight });

const pixels = (jpeg: Buffer, width: number) =>
  sharp(jpeg)
    .resize({ ...box(width), fit: "inside", withoutEnlargement: true })
    .raw()
    .toBuffer();

describe("dropUnusedScans", () => {
  const cases: [string, FixtureOptions][] = [
    ["4:2:0", {}],
    ["4:4:4", { chromaSubsampling: "4:4:4" }],
    ["greyscale", { space: "b-w" }],
    ["cmyk", { space: "cmyk" }],
    ["a size that is not a multiple of the block", { width: 1999, height: 1001 }],
    ["more blocks than one end-of-band run covers", { width: 2600, height: 1500 }],
  ];

  it.each(cases)("removes most of the file and no pixel changes: %s", async (_name, options) => {
    const jpeg = await photoLike(options);
    const stripped = dropUnusedScans(jpeg, box(200));

    expect(stripped.length).toBeLessThan(jpeg.length / 2);
    expect((await pixels(stripped, 200)).equals(await pixels(jpeg, 200))).toBe(true);
  });

  // sharp picks the decode scale, and this module has to predict it. A sharp release
  // that moves the threshold shows up here: too eager and the pixels change.
  it("starts exactly where sharp switches to a 1/8 decode", async () => {
    const jpeg = await photoLike({ width: 1800, height: 900 });

    expect(dropUnusedScans(jpeg, box(201))).toBe(jpeg);

    const stripped = dropUnusedScans(jpeg, box(200));
    expect(stripped).not.toBe(jpeg);
    expect((await pixels(stripped, 200)).equals(await pixels(jpeg, 200))).toBe(true);
  });

  it("uses the height when it is the tighter limit", async () => {
    const jpeg = await photoLike({ width: 1000, height: 2000 });

    expect(dropUnusedScans(jpeg, { width: 1000, height: 200 })).not.toBe(jpeg);
    expect(dropUnusedScans(jpeg, { width: 1000, height: 1000 })).toBe(jpeg);
  });

  // sharp never shrinks an axis by more than its length, so these decode at 1/4 or more
  it.each([3, 6, 8, 9, 40])("changes no pixel of a strip %i px high", async (height) => {
    const jpeg = await photoLike({ width: 2000, height, chromaSubsampling: "4:4:4" });
    const stripped = dropUnusedScans(jpeg, box(200));

    expect(stripped === jpeg).toBe(height < 9);
    expect((await pixels(stripped, 200)).equals(await pixels(jpeg, 200))).toBe(true);
  });

  it("gives up on a file made to be slow to walk", async () => {
    const jpeg = await photoLike();
    const end = jpeg.length - 2;
    const lastScan = jpeg.lastIndexOf(Buffer.from([0xff, 0xda]));
    const manyScans = Array<Buffer>(100).fill(jpeg.subarray(lastScan, end));
    const stuffed = Buffer.alloc(1_200_000, Buffer.from([0xff, 0]));

    for (const padding of [Buffer.concat(manyScans), stuffed]) {
      const slow = Buffer.concat([jpeg.subarray(0, end), padding, jpeg.subarray(end)]);
      expect(dropUnusedScans(slow, box(200))).toBe(slow);
    }
  });

  it("returns a baseline jpeg, a png and junk untouched", async () => {
    const baseline = await photoLike({ progressive: false });
    const png = await sharp(baseline).png().toBuffer();
    const junk = Buffer.from([0xff, 0xd8, 0xff]);

    for (const input of [baseline, png, junk, Buffer.alloc(0)]) {
      expect(dropUnusedScans(input, box(10))).toBe(input);
    }
  });

  it("returns a file cut off at any point untouched", async () => {
    const jpeg = await photoLike();

    // 97 is prime, so the cuts land on headers, inside segments and inside scans
    for (let length = 0; length < jpeg.length; length += Math.ceil(jpeg.length / 97)) {
      const cut = jpeg.subarray(0, length);
      expect(dropUnusedScans(cut, box(200))).toBe(cut);
    }
  });

  // libjpeg smooths a file whose coefficients never fully arrived, so removing scans
  // from one would change the result.
  it("returns a file that is missing a scan untouched", async () => {
    const jpeg = await photoLike();
    const lastScan = jpeg.lastIndexOf(Buffer.from([0xff, 0xda]));
    const incomplete = Buffer.concat([jpeg.subarray(0, lastScan), jpeg.subarray(-2)]);

    expect((await sharp(incomplete).metadata()).width).toBe(2000);
    expect(dropUnusedScans(incomplete, box(200))).toBe(incomplete);
  });
});

describe("compress with dropJpegScans", () => {
  it.each(["image/jpeg", "image/webp", "image/avif", "image/png"])(
    "produces the same %s bytes",
    async (contentType) => {
      const jpeg = await photoLike();
      const options = { contentType, width: 160 };

      const plain = await compress(jpeg, options);
      const dropped = await compress(jpeg, { ...options, dropJpegScans: true });

      expect(dropped.equals(plain)).toBe(true);
    }
  );

  // Upright, this photo is 1000 wide. 1/8 starts at 111 and below, but going by the stored
  // 2000 it would start at 222, and the widths between would lose detail.
  it.each([100, 150, 200])("goes by the upright size at width %i", async (width) => {
    const stored = await photoLike();
    const jpeg = await sharp(stored)
      .withMetadata({ orientation: 6 })
      .jpeg({ quality: 88, progressive: true })
      .toBuffer();
    const options = { contentType: "image/png", width, orientation: 6 };

    const plain = await compress(jpeg, options);
    const dropped = await compress(jpeg, { ...options, dropJpegScans: true });

    expect((await sharp(plain).metadata()).width).toBe(width);
    expect(dropped.equals(plain)).toBe(true);
  });

  it("leaves a request without a width alone", async () => {
    const jpeg = await makeJpeg({ width: 300, height: 200 });
    const plain = await compress(jpeg, {});

    expect((await compress(jpeg, { dropJpegScans: true })).equals(plain)).toBe(true);
  });
});
