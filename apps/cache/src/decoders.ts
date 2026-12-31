import sharp from "sharp";

/**
 * Leaves libvips only the decoders for the formats the proxy resizes.
 *
 * libvips picks a decoder from the bytes, not from the content type, so an SVG, TIFF
 * or HEIF file sent as `image/png` reached its decoder. Those libraries have had
 * remote code execution bugs, and the proxy never needs them. A blocked file is
 * undecodable like any other, so its original bytes are relayed.
 *
 * It applies to the whole process, so the entry point calls it and not `buildServer`:
 * the tests read AVIF back.
 */
export function restrictDecoders(): void {
  sharp.block({ operation: ["VipsForeignLoad"] });
  sharp.unblock({
    operation: [
      "VipsForeignLoadJpeg",
      "VipsForeignLoadPng",
      "VipsForeignLoadWebp",
      "VipsForeignLoadNsgif",
    ],
  });
}
