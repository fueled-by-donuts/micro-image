// Next serves public/ with max-age=0, so every repeat view revalidates these.
// A day, not immutable: the names carry no content hash.
const showcaseImages = ["/neom-bA32w6lebJg-unsplash.jpg", "/sniffa.gif"];

const { version } = require("../../packages/micro-image-image/package.json");

// Every address but a file's, the benchmark's and Next.js's own.
const anyPage = ":page((?!api/|_next/|versus-live/|bench$)[^.]+)";
const wantsMarkdown = [{ type: "header", key: "accept", value: ".*text/markdown.*" }];
const docsUrl = process.env.NEXT_PUBLIC_DOCS_URL || "http://localhost:3000";

const install = ["installation", "quickstart", "quick-start", "getting-started", "get-started"];
/** Addresses people and agents guess, and the page that answers them. */
const guessed = {
  ...Object.fromEntries(["docs", "setup", ...install].map((name) => [name, "/install"])),
  props: "/usage",
  api: "/usage",
  "api-reference": "/usage",
  configuration: "/proxy",
  plugin: "/build-plugin",
  benchmarks: "/comparison",
};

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
  headers: async () => [
    ...showcaseImages.map((source) => ({
      source,
      headers: [{ key: "Cache-Control", value: "public, max-age=86400" }],
    })),
    // one address, two answers: a cache must not give a browser the Markdown
    ...["/", `/${anyPage}`].map((source) => ({
      source,
      headers: [
        { key: "Vary", value: "Accept" },
        { key: "Link", value: '</llms.txt>; rel="llms-txt"' },
      ],
    })),
    // search engines keep the page, not its Markdown
    ...[
      ["/index.md", "/"],
      ["/:page((?!index\\.md$).+)\\.md", "/:page"],
    ].map(([source, page]) => ({
      source,
      headers: [{ key: "Link", value: `<${docsUrl}${page}>; rel="canonical"` }],
    })),
  ],
  redirects: async () => [
    { source: "/docs/:page(.+)", destination: "/:page", statusCode: 301 },
    ...Object.entries(guessed).flatMap(([name, destination]) => [
      { source: `/${name}`, destination, statusCode: 301 },
      { source: `/${name}.md`, destination: `${destination}.md`, statusCode: 301 },
    ]),
  ],
  rewrites: async () => ({
    // a coding agent asks for Markdown in its Accept header. No browser does.
    beforeFiles: [
      { source: "/", has: wantsMarkdown, destination: "/index.md" },
      { source: `/${anyPage}`, has: wantsMarkdown, destination: "/:page.md" },
    ],
    // the pages the comparison figures load
    afterFiles: [{ source: "/versus-live/:path*", destination: "/api/versus/:path*" }],
    fallback: [{ source: "/:page(.+)\\.md", destination: "/api/not-found" }],
  }),
  outputFileTracingIncludes: { "/api/versus/*": ["./versus/recordings/**/*"] },
  experimental: {
    // TypeScript 7 does not expose the compiler API Next.js links against, so
    // Next shells out to `tsc` instead. Drop this once Next supports the TS7 API.
    useTypeScriptCli: true,
  },
};
