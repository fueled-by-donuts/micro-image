export interface NavLink {
  href: string;
  label: string;
}

export const repositoryUrl = "https://github.com/fueled-by-donuts/micro-image";

/** The address of a page on the live site, for search engines. A build can leave the setting out. */
export const siteUrl = (path: string) =>
  new URL(path, process.env.NEXT_PUBLIC_DOCS_URL || "http://localhost:3000").href;

/** Where a page's Markdown is: `/install` is at `/install.md`, and `/` at `/index.md`. */
export const markdownPath = (page: string) => `${page === "/" ? "/index" : page}.md`;

export const nav: Array<{ title: string; links: NavLink[] }> = [
  {
    title: "Start",
    links: [
      { href: "/", label: "Overview" },
      { href: "/install", label: "Installation" },
      { href: "/usage", label: "Usage" },
    ],
  },
  {
    title: "Learn",
    links: [
      { href: "/how-it-works", label: "How It Works" },
      { href: "/build-plugin", label: "Build Plugin" },
      { href: "/comparison", label: "Comparison" },
      { href: "/showcase", label: "Showcase" },
    ],
  },
  {
    title: "Compare",
    links: [
      { href: "/vs/next-image", label: "vs next/image" },
      { href: "/vs/nuxt-image", label: "vs Nuxt Image" },
      { href: "/vs/unpic", label: "vs unpic" },
      { href: "/vs/astro-assets", label: "vs astro:assets" },
      { href: "/vs/vite-imagetools", label: "vs vite-imagetools" },
      { href: "/vs/openimg", label: "vs openimg" },
      { href: "/vs/imgproxy", label: "vs imgproxy" },
      { href: "/vs/ipx", label: "vs ipx" },
      { href: "/vs/imagor", label: "vs imagor" },
      { href: "/vs/thumbor", label: "vs thumbor" },
    ],
  },
  {
    title: "Servers",
    links: [
      { href: "/proxy", label: "The Proxy" },
      { href: "/providers", label: "ipx and imgproxy" },
    ],
  },
  {
    title: "Project",
    links: [
      { href: "/roadmap", label: "Roadmap" },
      { href: "/motivation", label: "Motivation" },
    ],
  },
];
