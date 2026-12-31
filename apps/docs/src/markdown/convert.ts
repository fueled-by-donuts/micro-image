import { siteUrl } from "../layouts/nav";

const blockTags = new Set(
  "address article aside blockquote dd details div dl dt figcaption figure footer h1 h2 h3 h4 header li main ol p pre section summary table ul".split(
    " "
  )
);

/** Controls and drawings. A reader of text has no use for them. */
const skipped = "svg, button, input, img, video, script, style, nav, [aria-hidden=true]";

const isElement = (node: Node): node is Element => node.nodeType === 1;
const isBlock = (node: Node): boolean =>
  isElement(node) &&
  !node.matches(skipped) &&
  (blockTags.has(node.localName) ||
    node.matches("[role=radiogroup]") ||
    Array.from(node.childNodes).some(isBlock));

/** An empty value, or what a figure says until its script runs: "Measuring the file…" */
const isPending = (text: string) => !/[\p{L}\p{N}]/u.test(text) || text.endsWith("…");

const tidy = (text: string) =>
  text
    .replace(/\u2060/g, "")
    .replace(/\s+/g, " ")
    .trim();

/** Longer than any run of backticks in the text, so the text can't close it. */
const fence = (text: string, shortest: number) =>
  "`".repeat(Math.max(shortest, ...Array.from(text.matchAll(/`+/g), ([run]) => run.length + 1)));

/** A link to a page of this site goes to its Markdown. */
function address(href: string) {
  if (!href.startsWith("/")) return href;
  const [path, hash] = href.split("#");
  return siteUrl(markdownPath(path)) + (hash ? `#${hash}` : "");
}

/** Where a page's Markdown is: `/install` is at `/install.md`, and `/` at `/index.md`. */
export const markdownPath = (page: string) => `${page === "/" ? "/index" : page}.md`;

/** CSS keeps two elements apart, or a `block` one from its text, where the HTML has no space. */
function append(text: string, node: Node) {
  const next = inline(node);
  if (!isElement(node) || !next || !/\S$/.test(text)) return text + next;
  const before = node.previousSibling;
  const isApart = (before && isElement(before)) || node.classList.contains("block");
  return isApart ? `${text} ${next}` : text + next;
}

function inline(node: Node): string {
  if (node.nodeType === 3) return node.textContent ?? "";
  if (!isElement(node) || node.matches(skipped)) return "";
  const text =
    node.localName === "code" ? source(node) : Array.from(node.childNodes).reduce(append, "");
  if (!text.trim()) return text;
  if (node.localName === "br") return " ";
  if (node.localName === "code") {
    const mark = fence(text, 1);
    return mark + text + mark;
  }
  if (node.localName === "a") {
    const href = node.getAttribute("href") ?? "";
    // a heading links to itself, and Markdown has no address for a part of a page
    return href.startsWith("#") ? text : `[${tidy(text)}](${address(href)})`;
  }
  return text;
}

const line = (node: Node) => tidy(inline(node));
const indent = (text: string) => text.replace(/\n(?=.)/g, "\n  ");

function table(element: Element) {
  const rows = Array.from(element.querySelectorAll("tr"), (row) =>
    Array.from(row.children, (cell) => line(cell).replaceAll("|", "\\|"))
  );
  const [head, ...body] = rows;
  return [head, head.map(() => "---"), ...body].map((row) => `| ${row.join(" | ")} |`).join("\n");
}

const languages: Record<string, string> = { Terminal: "sh", "The proxy": "sh" };

/** The code as it is written, without a longer copy that only holds room for it. */
function source(node: Node): string {
  if (node.nodeType === 3) return node.textContent ?? "";
  if (!isElement(node) || node.matches(skipped)) return "";
  return Array.from(node.childNodes, source).join("");
}

function listing(pre: Element, title: string) {
  const code = source(pre).replace(/\n$/, "");
  const extension = /\.(\w+)$/.exec(title)?.[1];
  const mark = fence(code, 3);
  return `${mark}${languages[title] ?? extension ?? ""}\n${code}\n${mark}`;
}

/** The option that is on, then the others: the page can only show what one of them gives. */
function choice(group: Element) {
  const labels = Array.from(group.querySelectorAll("label"));
  const isOn = (label: Element) => label.querySelector("input")?.hasAttribute("checked") ?? false;
  const others = labels.filter((label) => !isOn(label)).map(line);
  return `${group.getAttribute("aria-label")}: ${labels.filter(isOn).map(line).join("")} (or ${others.join(", ")})`;
}

function definitions(list: Element) {
  const items: Array<{ name: string; values: string[] }> = [];
  for (const part of list.querySelectorAll("dt, dd")) {
    if (part.localName === "dt") items.push({ name: line(part), values: [] });
    else items.at(-1)!.values.push(line(part));
  }
  return items
    .map(({ name, values }) => ({ name, value: values.filter(Boolean).join(" ") }))
    .filter(({ value }) => !value || !isPending(value))
    .map(({ name, value }) => (value ? `- ${name}: ${value}` : `- ${name}`))
    .join("\n");
}

function block(element: Element): string {
  if (element.matches(skipped)) return "";
  if (element.matches("[role=radiogroup]")) return choice(element);
  if (element.matches("[data-code]")) {
    const pre = element.querySelector("pre")!;
    const title = blocks(element.firstElementChild!);
    return [title && `${title}:`, listing(pre, title)].filter(Boolean).join("\n\n");
  }
  const { localName } = element;
  if (/^h[1-6]$/.test(localName)) return `${"#".repeat(Number(localName[1]))} ${line(element)}`;
  if (localName === "pre") return listing(element, "");
  if (localName === "table") return table(element);
  if (localName === "dl") return definitions(element);
  if (localName === "ul" || localName === "ol") {
    return Array.from(element.children, blocks)
      .filter(Boolean)
      .map((item) => `- ${indent(item)}`)
      .join("\n");
  }
  if (localName === "summary") return `**${line(element)}**`;
  return blocks(element);
}

/** Every block in the element, with the text between them as paragraphs. */
function blocks(parent: Element): string {
  const parts: string[] = [];
  let text = "";
  const endText = () => {
    const paragraph = tidy(text);
    if (!isPending(paragraph)) parts.push(paragraph);
    text = "";
  };
  for (const node of parent.childNodes) {
    if (isBlock(node)) {
      endText();
      parts.push(block(node as Element));
    } else {
      text = append(text, node);
    }
  }
  endText();
  return parts.filter(Boolean).join("\n\n");
}

/** What a page says, as Markdown: its `main`, without the menus around it. */
export const toMarkdown = (page: Document) => blocks(page.querySelector("main")!);
