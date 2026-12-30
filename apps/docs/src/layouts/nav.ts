export interface NavLink {
  href: string;
  label: string;
  /** Places on the page that are worth their own row under it. */
  parts?: NavLink[];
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
      {
        href: "/comparison",
        label: "Comparison",
        parts: [
          { href: "/comparison#live", label: "Comparison O: Live" },
          { href: "/comparison#budget", label: "Comparison L: Same Data" },
          { href: "/comparison#end-to-end", label: "Comparison M: End to End" },
          { href: "/comparison#scroll", label: "Comparison N: Scroll" },
          { href: "/comparison#three-numbers", label: "Comparison I: Three Numbers" },
          { href: "/comparison#receipts", label: "Comparison J: Receipts" },
          { href: "/comparison#connection", label: "Comparison K: Connection" },
          { href: "/comparison#race", label: "Comparison F: Race" },
          { href: "/comparison#sentence", label: "Comparison G: Sentence" },
          { href: "/comparison#all-times", label: "Comparison H: All Times" },
          { href: "/comparison#size", label: "Comparison A: Size" },
          { href: "/comparison#load-time", label: "Comparison B: Time" },
          { href: "/comparison#download", label: "Comparison C: Download" },
          { href: "/comparison#traffic", label: "Comparison D: Traffic" },
          { href: "/comparison#scorecard", label: "Comparison E: Scorecard" },
        ],
      },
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
