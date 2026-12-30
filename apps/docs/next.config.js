// Next serves public/ with max-age=0, so every repeat view revalidates these.
// A day, not immutable: the names carry no content hash.
const showcaseImages = ["/neom-bA32w6lebJg-unsplash.jpg", "/sniffa.gif"];

const { version } = require("../../packages/micro-image-image/package.json");

module.exports = {
  // shown in the header
  env: { MICRO_IMAGE_VERSION: version },
  // The Dockerfile sets this to "standalone". Everywhere else runs `next start`.
  output: process.env.NEXT_OUTPUT,
  reactStrictMode: true,
  images: {
    // The live comparison is the only page that uses next/image. Another photo, or a file
    // that scripts/warm-images.mjs didn't make, could take more memory than the site has.
    localPatterns: [
      { pathname: showcaseImages[0], search: "" },
      // the benchmark's photos, which are not in the site's container
      { pathname: "/bench/**", search: "" },
    ],
    // a year, so that the files made for the container are never made again
    minimumCacheTTL: 31_536_000,
  },
  // /api/meta shares the proxy's address guard, which is TypeScript source
  transpilePackages: ["micro-image-cache"],
  headers: async () =>
    showcaseImages.map((source) => ({
      source,
      headers: [{ key: "Cache-Control", value: "public, max-age=86400" }],
    })),
  experimental: {
    // TypeScript 7 does not expose the compiler API Next.js links against, so
    // Next shells out to `tsc` instead. Drop this once Next supports the TS7 API.
    useTypeScriptCli: true,
  },
};
