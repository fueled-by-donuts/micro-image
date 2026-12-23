// Usage: node features.cjs <src dir> <out json>
// Candidate detectors for "encode this one at 4:4:4". All are computed on what the proxy would have
// in hand: the source's metadata, and the resized RGB about to be encoded.
//
// - format, jpegChroma: free, from sharp's metadata.
// - chromaLoss: the mean absolute difference between each pixel's Cb/Cr (BT.601, full range, as
//   libheif converts) and its 2x2 block's mean. That is exactly what 4:2:0's average downsampling
//   throws away before upsampling, in 8-bit code values.
// - edgeBlocks: the share of 2x2 blocks whose Cb or Cr spans more than 32 code values: a sharp
//   colour edge inside one chroma sample.
const sharp = require("/w/sharp/node_modules/sharp");
const fs = require("fs"),
  path = require("path");
sharp.cache(false);
sharp.concurrency(1);
const [SRC, OUT] = process.argv.slice(2);
const WIDTHS = [1920, 1200, 828, 640, 256];

function chromaStats(data, w, h) {
  let loss = 0,
    n = 0,
    edge = 0,
    blocks = 0;
  const cb = new Float32Array(4),
    cr = new Float32Array(4);
  for (let y = 0; y + 1 < h; y += 2)
    for (let x = 0; x + 1 < w; x += 2) {
      for (let k = 0; k < 4; k++) {
        const i = ((y + (k >> 1)) * w + x + (k & 1)) * 3,
          r = data[i],
          g = data[i + 1],
          b = data[i + 2];
        cb[k] = -0.168736 * r - 0.331264 * g + 0.5 * b;
        cr[k] = 0.5 * r - 0.418688 * g - 0.081312 * b;
      }
      const mb = (cb[0] + cb[1] + cb[2] + cb[3]) / 4,
        mr = (cr[0] + cr[1] + cr[2] + cr[3]) / 4;
      let lo1 = 1e9,
        hi1 = -1e9,
        lo2 = 1e9,
        hi2 = -1e9;
      for (let k = 0; k < 4; k++) {
        loss += Math.abs(cb[k] - mb) + Math.abs(cr[k] - mr);
        if (cb[k] < lo1) lo1 = cb[k];
        if (cb[k] > hi1) hi1 = cb[k];
        if (cr[k] < lo2) lo2 = cr[k];
        if (cr[k] > hi2) hi2 = cr[k];
      }
      n += 8;
      blocks++;
      if (hi1 - lo1 > 32 || hi2 - lo2 > 32) edge++;
    }
  return { chromaLoss: loss / n, edgeBlocks: edge / blocks };
}

(async () => {
  const res = {};
  for (const f of fs.readdirSync(SRC).sort()) {
    const name = f.replace(/\.[^.]+$/, ""),
      buf = fs.readFileSync(path.join(SRC, f));
    const m = await sharp(buf).metadata();
    res[name] = {
      format: m.format,
      jpegChroma: m.chromaSubsampling ?? null,
      width: m.width,
      height: m.height,
      widths: {},
    };
    for (const W of WIDTHS.filter((w) => w <= m.width)) {
      const { data, info } = await sharp(buf)
        .resize({ width: W })
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      const t0 = process.hrtime.bigint();
      const s = chromaStats(data, info.width, info.height);
      const ms = Number(process.hrtime.bigint() - t0) / 1e6;
      res[name].widths[W] = { ...s, ms };
    }
    console.log(name, JSON.stringify(res[name]));
  }
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1));
})();
