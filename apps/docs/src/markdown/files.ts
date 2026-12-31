import { markdownPath, nav, repositoryUrl, siteUrl } from "../layouts/nav";
import { price } from "../price";
import { toMarkdown } from "./convert";

/** The built pages, by their address. */
export type Pages = ReadonlyMap<string, Document>;

const describe = (page: Document) =>
  page.querySelector("meta[name=description]")!.getAttribute("content")!;

const markdownUrl = (href: string) => siteUrl(markdownPath(href));

/** An agent often reads one page and no other, so each one says what this is and where to start. */
export function pageMarkdown(pages: Pages, href: string) {
  const [title, ...rest] = toMarkdown(pages.get(href)!).split("\n\n");
  const about = [
    `> micro-image: ${describe(pages.get("/")!)} ${price}`,
    `> Set it up: ${markdownUrl("/install")}. Every page: ${siteUrl("/llms.txt")}`,
  ].join("\n>\n");
  return `${[title, about, ...rest].join("\n\n")}\n`;
}

/** The commands on the installation page: each section's title, with the first thing to run in it. */
function commands(install: Document) {
  return Array.from(install.querySelectorAll("main h2"), (heading) => {
    let next = heading.nextElementSibling;
    while (next && !next.matches("h2, [data-code]")) next = next.nextElementSibling;
    const command = next?.matches("[data-code]") ? next.querySelector("pre")!.textContent! : "";
    return { id: heading.id, title: heading.textContent!, command };
  });
}

export function llmsText(pages: Pages) {
  const all = commands(pages.get("/install")!);
  const proxy = all.find(({ id }) => id === "proxy")!;
  const packages = all.filter(({ command }) => /^(npm install|npx) /.test(command));
  const sections = nav.map(({ title, links }) =>
    [
      `## ${title}`,
      links
        .map(
          ({ href, label }) => `- [${label}](${markdownUrl(href)}): ${describe(pages.get(href)!)}`
        )
        .join("\n"),
    ].join("\n\n")
  );
  return `${[
    "# micro-image",
    `> ${describe(pages.get("/")!)}`,
    price,
    "## Set It Up",
    `Run the proxy. Replace the address with the site that hosts your images:`,
    `\`\`\`sh\n${proxy.command}\n\`\`\``,
    "Then install the package for your framework:",
    packages.map(({ title, command }) => `- ${title}: \`${command}\``).join("\n"),
    `TanStack Start and React Router use the package for React with Vite. Each package also needs the proxy's address, and all but \`@micro-image/image\` have a build plugin to add to your config. The code for each framework is in ${markdownUrl("/install")}. Example apps: ${repositoryUrl}/tree/main/examples`,
    "## Read These Docs as Markdown",
    `Add \`.md\` to a page's address, or send \`Accept: text/markdown\`. The home page is ${markdownUrl("/")}.`,
    ...sections,
  ].join("\n\n")}\n`;
}
