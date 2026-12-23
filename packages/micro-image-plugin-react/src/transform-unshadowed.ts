import {
  imageModule,
  quotedEntity,
  Rewriter,
  type OpeningElement,
  type TransformResult,
} from "./rewrite";

/** An ESTree node, as far as this file reads one. */
interface Node {
  type: string;
  start: number;
  end: number;
  [key: string]: unknown;
}

/** The bundler's own parser, `this.parse` in a plugin hook. */
export type Parse = (code: string, options: { lang: "jsx" | "tsx" }) => unknown;

/** Babel's first names for `generateUid("micro")`, which this has to match. Past these it differs. */
const uids = ["_micro", ...Array.from({ length: 8 }, (_, index) => `_micro${index + 2}`)];

/**
 * `transformReact` for the common file: the one where the imported name appears
 * nowhere else as an identifier. Then nothing can shadow or reassign it, so every
 * `<Image>` is the import, and that needs no scope analysis.
 *
 * Returns undefined when the file is not that simple. This never decides a scope
 * question itself; the caller asks `transformReact`, which has Babel's.
 */
export function transformUnshadowed(
  code: string,
  id: string,
  parse: Parse
): TransformResult | null | undefined {
  // Babel would have to pick another name, or see through an escape in one.
  if (code.includes("_micro") || code.includes("\\u")) return undefined;
  // ESTree parsers leave JSX entities undecoded, and may not count a BOM in offsets.
  if (quotedEntity.test(code) || code.startsWith("\uFEFF")) return undefined;

  let body: Node[];
  try {
    const lang = id.endsWith(".tsx") ? "tsx" : "jsx";
    body = (parse(code, { lang }) as { body: Node[] }).body;
  } catch {
    // Not this parser's syntax. Rollup's, under Vite 7, reads no TypeScript.
    return undefined;
  }

  const imported = new Set<string>();
  for (const node of body) {
    if (node.type !== "ImportDeclaration") continue;
    if ((node.source as Node).value !== imageModule) continue;
    if (node.importKind === "type" || node.phase) return undefined;
    for (const specifier of node.specifiers as Node[]) {
      const isDefault =
        specifier.type === "ImportDefaultSpecifier" ||
        (specifier.type === "ImportSpecifier" && (specifier.imported as Node).name === "default");
      if (!isDefault) continue;
      if (specifier.importKind === "type") return undefined;
      imported.add((specifier.local as Node).name as string);
    }
  }
  if (imported.size === 0) return null;

  const elements: Node[] = [];
  let identifiers = 0;
  const visit = (value: unknown) => {
    if (typeof value !== "object" || value === null) return;
    if (Array.isArray(value)) {
      for (const item of value) visit(item);
      return;
    }
    const node = value as Node;
    if (node.type === "Identifier" && imported.has(node.name as string)) identifiers++;
    if (node.type === "JSXOpeningElement") {
      const name = node.name as Node;
      if (name.type === "JSXIdentifier" && imported.has(name.name as string)) elements.push(node);
    }
    for (const key in node) visit(node[key]);
  };
  visit(body);
  // One each, in the import itself. Any other may be a shadow or an assignment.
  if (identifiers !== imported.size) return undefined;

  const rewriter = new Rewriter(code);
  let used = 0;
  for (const element of elements.sort((a, b) => a.start - b.start)) {
    rewriter.rewrite(element as unknown as OpeningElement, () => uids[used++]);
  }
  if (used > uids.length) return undefined;

  let directivesEnd = 0;
  for (const node of body) {
    if (!node.directive) break;
    directivesEnd = node.end;
  }
  return rewriter.finish(id, directivesEnd);
}
