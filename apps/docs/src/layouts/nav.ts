export interface NavLink {
  href: string;
  label: string;
}

export const repositoryUrl = "https://github.com/fueled-by-donuts/micro-image";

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
