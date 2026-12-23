/**
 * Removes the scans of a progressive JPEG that an eighth-scale decode ignores.
 *
 * For a small variant, sharp asks libjpeg to decode at 1/8 scale. Each 8x8 block
 * then becomes one pixel, computed from the block's DC coefficient alone. A
 * progressive file stores its AC coefficients in separate scans, and libjpeg still
 * runs the Huffman decoder over every one of them before throwing the result away.
 * On the docs photo (5272x3948) the unused luma scans are 3.0 of 3.6 MB.
 *
 * Chroma stored at half resolution is decoded at 2/8 so that it lands on the same
 * grid as luma. It does use AC coefficients, so its scans stay.
 *
 * The decoded pixels are identical. Section numbers refer to ITU-T T.81 (1992).
 */

const SOF2 = 0xc2; // progressive DCT, Huffman coding (Table B.1)
const DHT = 0xc4;
const EOI = 0xd9;
const SOS = 0xda;
const DRI = 0xdd;

const blockSize = 8;

/** The decode scale handled here: 1/8, one output pixel per block. */
const shrink = 8;

/** Longest end-of-band run one symbol can carry: EOB14 with 14 set bits (G.1.2.2). */
const maxEobRun = 32767;

/**
 * This runs on the event loop, over bytes a stranger chose, so the work is bounded. A
 * file past either limit is left as it is. Encoders write about ten scans, and 32 MB of
 * ordinary entropy-coded data holds about 125,000 bytes of 0xff.
 */
const maxScans = 100;
const maxMarkers = 500_000;

interface Component {
  id: number;
  h: number;
  v: number;
}

interface Scan {
  start: number;
  end: number;
  componentIds: number[];
  /** First coefficient of the band, in zigzag order. 0 is the DC scan. */
  spectralStart: number;
}

interface ProgressiveJpeg {
  width: number;
  height: number;
  components: Component[];
  scans: Scan[];
  /** Offset of the EOI marker. */
  end: number;
}

/**
 * Offset of the first marker after entropy-coded data, or -1 when the data is cut off
 * or `budget` runs out.
 */
function endOfEntropyData(buffer: Buffer, from: number, budget: { markers: number }): number {
  let at = buffer.indexOf(0xff, from);

  while (at !== -1 && at + 1 < buffer.length && budget.markers-- > 0) {
    const next = buffer[at + 1]!;

    if (next === 0xff) {
      // fill byte before a marker (B.1.1.2)
      at += 1;
    } else if (next === 0 || (next >= 0xd0 && next <= 0xd7)) {
      // stuffed zero (B.1.1.5) or restart marker: still inside the scan
      at = buffer.indexOf(0xff, at + 2);
    } else {
      return at;
    }
  }

  return -1;
}

/**
 * Walks the file by its segment lengths. Returns `null` for anything that is not a
 * complete progressive JPEG whose scans deliver every coefficient at full precision:
 * libjpeg estimates missing coefficients from neighbouring blocks, so an incomplete
 * file decodes differently once scans are removed. Stops at the frame header, before
 * reading the scans, when `accept` turns the dimensions down.
 */
function parseProgressive(
  buffer: Buffer,
  accept: (width: number, height: number) => boolean
): ProgressiveJpeg | null {
  if (buffer.length < 4 || buffer.readUInt16BE(0) !== 0xffd8) {
    return null;
  }

  let frame: Pick<ProgressiveJpeg, "width" | "height" | "components"> | undefined;
  const scans: Scan[] = [];
  // Per component, the lowest bit still missing from each coefficient; -1 is unseen.
  const missingBits = new Map<number, Int8Array>();
  const budget = { markers: maxMarkers };
  let at = 2;

  while (at + 2 <= buffer.length && budget.markers-- > 0) {
    if (buffer[at] !== 0xff) {
      return null;
    }

    const marker = buffer[at + 1]!;

    if (marker === EOI) {
      const complete = [...missingBits.values()].every((bits) => bits.every((bit) => bit === 0));
      return frame && scans.length > 0 && complete ? { ...frame, scans, end: at } : null;
    }

    // Lengths count their own two bytes but not the marker (B.1.1.4)
    const length = at + 4 <= buffer.length ? buffer.readUInt16BE(at + 2) : 0;
    const next = at + 2 + length;

    if (length < 2 || next > buffer.length) {
      return null;
    }

    if (marker === SOF2) {
      // B.2.2: Lf(2) P(1) Y(2) X(2) Nf(1), then Ci(1) Hi|Vi(1) Tqi(1) per component
      const count = length >= 8 ? buffer[at + 9]! : 0;

      if (frame || count === 0 || length !== 8 + 3 * count) {
        return null;
      }

      const components = Array.from({ length: count }, (_, i) => {
        const sampling = buffer[at + 11 + 3 * i]!;
        return { id: buffer[at + 10 + 3 * i]!, h: sampling >> 4, v: sampling & 15 };
      });

      frame = {
        height: buffer.readUInt16BE(at + 5),
        width: buffer.readUInt16BE(at + 7),
        components,
      };

      if (!frame.width || !frame.height || components.some(({ h, v }) => !h || !v)) {
        return null;
      }

      if (!accept(frame.width, frame.height)) {
        return null;
      }

      components.forEach(({ id }) => missingBits.set(id, new Int8Array(64).fill(-1)));
    } else if (marker >= 0xc0 && marker <= 0xcf && marker !== DHT && marker !== 0xc8) {
      return null; // any other frame type, or arithmetic coding
    } else if (marker === SOS) {
      // B.2.3: Ls(2) Ns(1), then Csj(1) Tdj|Taj(1) per component, then Ss(1) Se(1) Ah|Al(1)
      const count = buffer[at + 4]!;
      const end = endOfEntropyData(buffer, next, budget);

      if (
        !frame ||
        scans.length === maxScans ||
        count === 0 ||
        length !== 6 + 2 * count ||
        end === -1
      ) {
        return null;
      }

      const componentIds = Array.from({ length: count }, (_, i) => buffer[at + 5 + 2 * i]!);
      const spectralStart = buffer[at + 5 + 2 * count]!;
      const spectralEnd = buffer[at + 6 + 2 * count]!;
      const pointTransform = buffer[at + 7 + 2 * count]! & 15;

      if (spectralEnd > 63 || spectralStart > spectralEnd) {
        return null;
      }

      for (const id of componentIds) {
        const bits = missingBits.get(id);

        if (!bits) {
          return null;
        }

        bits.fill(pointTransform, spectralStart, spectralEnd + 1);
      }

      scans.push({ start: at, end, componentIds, spectralStart });
      at = end;
      continue;
    }

    at = next;
  }

  return null;
}

/**
 * True when libjpeg decodes this component to one pixel per block at 1/8 scale.
 * It gives a component stored at lower resolution a larger inverse DCT instead of
 * upsampling it (`jpeg_core_output_dimensions` in libjpeg-turbo's jdmaster.c).
 */
function usesOnlyDc({ h, v }: Component, components: Component[]): boolean {
  const maxH = Math.max(...components.map((component) => component.h));
  const maxV = Math.max(...components.map((component) => component.v));

  return maxH % (h * 2) !== 0 || maxV % (v * 2) !== 0;
}

/**
 * sharp shrinks both axes by the larger ratio, but neither by more than its own
 * length, and the loader takes the smaller of the two. It drops to 1/4 when the
 * integer part is exactly 8 (`pipeline.cc`, "Lower shrink-on-load for known libjpeg
 * rounding errors"), so the result has to reach 9.
 */
function decodesAtAnEighth(
  width: number,
  height: number,
  target: { width: number; height: number }
): boolean {
  const ratio = Math.max(width / target.width, height / target.height);

  return Math.min(ratio, width, height) >= shrink + 1;
}

function segment(marker: number, payload: number[]): Buffer {
  const length = payload.length + 2;
  return Buffer.from([0xff, marker, length >> 8, length & 255, ...payload]);
}

/**
 * A scan that sets every AC coefficient of a component to zero, in a few bytes.
 *
 * Without it libjpeg sees that the AC coefficients never arrived and smooths the DC
 * values across blocks to hide it, which changes the pixels.
 */
function zeroAcScan(component: Component, frame: ProgressiveJpeg): Buffer {
  const maxH = Math.max(...frame.components.map(({ h }) => h));
  const maxV = Math.max(...frame.components.map(({ v }) => v));
  // Blocks in a scan of a single component (A.1.1, A.2.2)
  const across = Math.ceil(Math.ceil((frame.width * component.h) / maxH) / blockSize);
  const down = Math.ceil(Math.ceil((frame.height * component.v) / maxV) / blockSize);
  const blocks = across * down;

  // Symbol EOBn covers 2^n blocks plus the value of the n bits after it (G.1.2.2).
  // The full runs get the code 0 and the remainder the code 10.
  let bits = `0${"1".repeat(14)}`.repeat(Math.floor(blocks / maxEobRun));
  const remainder = blocks % maxEobRun;
  const exponent = remainder ? Math.floor(Math.log2(remainder)) : 0;

  if (remainder) {
    const extra = remainder - 2 ** exponent;
    bits += `10${exponent ? extra.toString(2).padStart(exponent, "0") : ""}`;
  }

  const data: number[] = [];

  for (let i = 0; i < bits.length; i += 8) {
    const byte = parseInt(bits.slice(i, i + 8).padEnd(8, "1"), 2);
    data.push(byte);

    if (byte === 0xff) {
      data.push(0);
    }
  }

  const acTable = 0x10;
  const codesPerLength = [1, 1, ...Array<number>(14).fill(0)];
  // EOB14, then EOBn for the remainder. The run length sits in the high four bits.
  const symbols = [0xe0, exponent << 4];

  return Buffer.concat([
    segment(DRI, [0, 0]),
    segment(DHT, [acTable, ...codesPerLength, ...symbols]),
    segment(SOS, [1, component.id, 0, 1, 63, 0]),
    Buffer.from(data),
  ]);
}

/**
 * The same JPEG without the scans a decode to `target` never reads, or `buffer`
 * itself when there is nothing to remove.
 *
 * Applies only where sharp picks a 1/8 decode. At 1/4 and 1/2 every scan
 * contributes to the pixels.
 *
 * One behaviour differs: corrupt data inside a removed scan is no longer noticed.
 */
export function dropUnusedScans(buffer: Buffer, target: { width: number; height: number }): Buffer {
  const jpeg = parseProgressive(buffer, (width, height) =>
    decodesAtAnEighth(width, height, target)
  );

  if (!jpeg) {
    return buffer;
  }

  const unused = jpeg.components.filter((component) => usesOnlyDc(component, jpeg.components));

  const unusedIds = new Set(unused.map(({ id }) => id));
  const parts: Buffer[] = [];
  let kept = 0;

  for (const { start, end, componentIds, spectralStart } of jpeg.scans) {
    // An AC scan always holds exactly one component (G.1.1.1.1)
    if (spectralStart > 0 && unusedIds.has(componentIds[0]!)) {
      parts.push(buffer.subarray(kept, start));
      kept = end;
    }
  }

  parts.push(buffer.subarray(kept, jpeg.end));
  parts.push(...unused.map((component) => zeroAcScan(component, jpeg)));
  parts.push(buffer.subarray(jpeg.end));

  return Buffer.concat(parts);
}
