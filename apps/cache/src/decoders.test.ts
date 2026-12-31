import sharp from "sharp";
import { beforeAll, describe, expect, it } from "vitest";
import { restrictDecoders } from "./decoders";
import { probe } from "./is-animated";
import { makeJpeg, makePng, makeSharpAnimatedGif, makeWebp } from "./test-helpers";

const pixel = sharp({ create: { width: 8, height: 8, channels: 3, background: "red" } });
const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"/>');

// the block is process-wide, and every test file has a process of its own
describe("restrictDecoders", () => {
  beforeAll(restrictDecoders);

  it.each([
    ["SVG", () => Promise.resolve(svg)],
    ["TIFF", () => pixel.clone().tiff().toBuffer()],
    ["AVIF", () => pixel.clone().avif().toBuffer()],
  ])("does not decode %s, whatever it is labelled", async (_, make) => {
    expect((await probe(await make())).size).toBeNull();
  });

  it.each([
    ["JPEG", makeJpeg],
    ["PNG", makePng],
    ["WebP", makeWebp],
    ["GIF", makeSharpAnimatedGif],
  ])("still decodes %s", async (_, make) => {
    expect((await probe(await make())).size).not.toBeNull();
  });
});
