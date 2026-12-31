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
  // No page of the site uses next/image, only the benchmark, and its photos are not in the
  // site's container. Making a large file takes more memory than the container has, so
  // the site refuses every other photo.
  images: { localPatterns: [{ pathname: "/bench/**", search: "" }] },
  // /api/meta shares the proxy's address guard, which is TypeScript source
  transpilePackages: ["micro-image-cache"],
  headers: async () =>
    showcaseImages.map((source) => ({
      source,
      headers: [{ key: "Cache-Control", value: "public, max-age=86400" }],
    })),
  // the pages the comparison figures load
  rewrites: async () => [{ source: "/versus-live/:path*", destination: "/api/versus/:path*" }],
  outputFileTracingIncludes: { "/api/versus/*": ["./versus/recordings/**/*"] },
  experimental: {
    // TypeScript 7 does not expose the compiler API Next.js links against, so
    // Next shells out to `tsc` instead. Drop this once Next supports the TS7 API.
    useTypeScriptCli: true,
  },
};
