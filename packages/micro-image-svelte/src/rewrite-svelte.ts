import {
  mayRewrite,
  rewriteUnshadowed,
  type ImageExport,
  type Node,
  type TransformResult,
} from "@micro-image/plugin-react";
import { parse } from "svelte/compiler";
import type { Plugin } from "vite";

const images: ImageExport[] = [{ module: "@micro-image/svelte", name: "default" }];

/**
 * Points `<Image src="./hero.jpg">` at the `?micro` loader, in one .svelte file.
 *
 * Svelte's parser returns no scopes. So a file is rewritten only when the name it
 * gives the component is used for nothing else, which leaves nothing to shadow it.
 */
export function transformSvelte(source: string, id: string): TransformResult | null {
  if (!mayRewrite(source, images)) return null;

  // Svelte's parser counts its offsets without the byte order mark.
  const code = source.replace(/^\uFEFF/, "");

  const root = parseSvelte(code);
  if (!root) return null;
  const scripts = [root.module, root.instance].filter((script) => script != null);
  // The hoisted import goes where the component's own is, so it has the same scope.
  const importing = scripts.find(({ content }) =>
    content.body.some((node) => (node.source as Node | undefined)?.value === images[0].module)
  );
  if (!importing) return null;

  asJsx(root.fragment);
  return (
    rewriteUnshadowed(code, id, {
      images,
      statements: scripts.flatMap(({ content }) => content.body),
      template: [root.fragment],
      importsAfter: importing.content.start,
      entitiesDecoded: true,
    }) ?? null
  );
}

interface Script {
  content: { start: number; body: Node[] };
}

interface SvelteRoot {
  /** Undefined in a file without one. */
  module?: Script | null;
  instance?: Script | null;
  css: { content: { start: number; end: number } } | null;
  fragment: Node;
}

const parseRoot = (code: string) => parse(code, { modern: true }) as unknown as SvelteRoot;

/** Undefined for a file Svelte cannot parse. Its own plugin reports what is wrong. */
function parseSvelte(code: string): SvelteRoot | undefined {
  try {
    return parseRoot(code);
  } catch {
    // Svelte parses styles too, and this runs before a preprocessor turns SCSS into CSS.
    for (const style of code.matchAll(/(<style(?:\s[^>]*)?>)([^]*?)<\/style\s*>/g)) {
      const root = parseWithoutStyle(code, style.index + style[1].length, style[2].length);
      if (root) return root;
    }
    return undefined;
  }
}

function parseWithoutStyle(code: string, start: number, length: number): SvelteRoot | undefined {
  const end = start + length;
  try {
    const root = parseRoot(code.slice(0, start) + " ".repeat(length) + code.slice(end));
    // Proof that the blanked text was the file's stylesheet, and not some of its code.
    const content = root.css?.content;
    return content?.start === start && content.end === end ? root : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Renames, in place, the parts of a Svelte template that `rewriteUnshadowed` reads
 * under their JSX names: components, their attributes, and names that are declared
 * by a string rather than an `Identifier`.
 */
function asJsx(value: unknown): void {
  if (typeof value !== "object" || value === null) return;
  for (const child of Object.values(value)) asJsx(child);

  const node = value as Node;
  switch (node.type) {
    case "Component": {
      const name = node.name as string;
      const end = node.start + "<".length + name.length;
      node.name = { type: "JSXIdentifier", name, end };
      node.type = "JSXOpeningElement";
      for (const attribute of node.attributes as Node[]) {
        if (attribute.type === "SpreadAttribute") attribute.type = "JSXSpreadAttribute";
        if (attribute.type !== "Attribute" && attribute.type !== "BindDirective") continue;
        attribute.name = { name: attribute.name };
        const parts = attribute.value;
        if (!Array.isArray(parts) || parts.length !== 1 || parts[0].type !== "Text") continue;
        attribute.value = { type: "Literal", value: parts[0].data };
      }
      break;
    }
    case "EachBlock":
      // {#each images as image, index}
      if (node.index) node.index = { type: "Identifier", name: node.index };
      break;
    case "LetDirective":
      // `let:item` declares `item`. In `let:item={other}` it only names the slot's prop.
      if (!node.expression) node.expression = { type: "Identifier", name: node.name };
      break;
  }
}

export const rewriteSvelte = (): Plugin => ({
  name: "@micro-image/svelte:rewrite",
  enforce: "pre",
  transform: {
    // Ahead of Svelte's plugin wherever each is listed, and of its preprocessors.
    order: "pre",
    filter: {
      // A framework may load a page again under a query. Vite's `?raw` and `?url` are not code.
      id: {
        include: /\.svelte(?:\?|$)/,
        exclude: [/[\\/]node_modules[\\/]/, /[?&](?:raw|url|direct)(?:[&=]|$)/],
      },
      code: images[0].module,
    },
    handler: transformSvelte,
  },
});
