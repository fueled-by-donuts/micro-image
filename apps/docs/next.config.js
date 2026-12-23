// Next serves public/ with max-age=0, so every repeat view revalidates these.
// A day, not immutable: the names carry no content hash.
const showcaseImages = ["/neom-bA32w6lebJg-unsplash.jpg", "/sniffa.gif"];

module.exports = {
  reactStrictMode: true,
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
