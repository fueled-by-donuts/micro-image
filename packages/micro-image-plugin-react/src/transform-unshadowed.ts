import {
  isTypeScript,
  reactImages,
  Rewriter,
  type ImageExport,
  type OpeningElement,
  type TransformResult,
} from "./rewrite";

/** An ESTree node, as far as this file reads one. */
export interface Node {
  type: string;
  start: number;
  end: number;
  [key: string]: unknown;
}

/** The bundler's own parser, `this.parse` in a plugin hook. */
export type Parse = (code: string, options: { lang: "jsx" | "tsx" }) => unknown;

/** Past this many images in one file, Babel's names stop counting up and this cannot match them. */
const babelNames = 9;

/**
 * `transformReact` for the common file: the one where the imported name appears
 * nowhere else as an identifier. Returns undefined when the file is not that
 * simple; the caller then asks `transformReact`, which has Babel's scopes.
 */
export function transformUnshadowed(
  code: string,
  id: string,
  parse: Parse,
  images: ImageExport[] = reactImages
): TransformResult | null | undefined {
  // Babel would have to pick another name, or see through an escape in one.
  if (code.includes("_micro") || code.includes("\\u")) return undefined;

  let body: Node[];
  try {
    const lang = isTypeScript(id) ? "tsx" : "jsx";
    body = (parse(code, { lang }) as { body: Node[] }).body;
  } catch {
    // Not this parser's syntax. Rollup's, under Vite 7, reads no TypeScript.
    return undefined;
  }

  let importsAfter = 0;
  for (const node of body) {
    if (!node.directive) break;
    importsAfter = node.end;
  }
  return rewriteUnshadowed(code, id, {
    images,
    statements: body,
    template: [],
    importsAfter,
    maxNames: babelNames,
  });
}

export interface UnshadowedFile {
  images: ImageExport[];
  /** The module's top-level statements, which hold its imports. */
  statements: Node[];
  /** What a template language parses outside those statements. */
  template: Node[];
  /** See `Rewriter.finish`. */
  importsAfter: number;
  /** The parser gives `a&b.jpg` for `src="a&amp;b.jpg"`, as Babel does. */
  entitiesDecoded?: boolean;
  maxNames?: number;
}

/**
 * Rewrites a file in which the component's local name is used for nothing but its
 * elements, not counting the places where a name can never be a variable. Then
 * nothing can shadow or reassign it, so every `<Image>` is the import, and that
 * needs no scope analysis.
 *
 * Returns undefined when the name appears anywhere else, null when there is
 * nothing to rewrite. This never decides a scope question itself.
 */
export function rewriteUnshadowed(
  code: string,
  id: string,
  file: UnshadowedFile
): TransformResult | null | undefined {
  // ESTree parsers may not count a BOM in their offsets.
  if (code.startsWith("\uFEFF")) return undefined;

  const imported = new Set<string>();
  const componentImports = new Set<Node>();
  for (const node of file.statements) {
    if (node.type !== "ImportDeclaration") continue;
    const names = file.images
      .filter((image) => image.module === (node.source as Node).value)
      .map((image) => image.name);
    if (names.length === 0) continue;
    if (node.importKind === "type" || node.phase) return undefined;
    for (const specifier of node.specifiers as Node[]) {
      const name =
        specifier.type === "ImportDefaultSpecifier"
          ? "default"
          : specifier.type === "ImportSpecifier" && (specifier.imported as Node).name;
      if (!names.includes(name as string)) continue;
      if (specifier.importKind === "type") return undefined;
      imported.add((specifier.local as Node).name as string);
      componentImports.add(specifier);
    }
  }
  if (imported.size === 0) return null;

  const elements: Node[] = [];
  const identifiers = new Set<string>();
  const visit = (value: unknown) => {
    if (typeof value !== "object" || value === null) return;
    if (Array.isArray(value)) {
      for (const item of value) visit(item);
      return;
    }
    const node = value as Node;
    if (componentImports.has(node)) return;
    if (node.type === "ImportSpecifier") {
      // `{ Image as Other }` binds only `Other`
      visit(node.local);
      return;
    }
    // Runs in the browser as a module of its own, or declares only a type.
    if (separateNames.has(node.type)) return;
    if (node.type === "Identifier") identifiers.add(node.name as string);
    if (node.type === "JSXOpeningElement") {
      const name = node.name as Node;
      if (name.type === "JSXIdentifier" && imported.has(name.name as string)) elements.push(node);
    }
    for (const key in node) {
      if (typeKeys.has(key) || isPropertyName(node, key)) continue;
      visit(node[key]);
    }
  };
  visit(file.statements);
  visit(file.template);
  // Any use of the name besides an element may be a shadow or an assignment.
  for (const name of imported) if (identifiers.has(name)) return undefined;

  const rewriter = new Rewriter(code);
  let used = 0;
  let counter = 0;
  const generateUid = () => {
    let name: string;
    do {
      counter++;
      name = counter === 1 ? "_micro" : `_micro${counter}`;
    } while (identifiers.has(name) || imported.has(name));
    used++;
    return name;
  };
  // ESTree parsers leave the entities in `src="a&amp;b.jpg"` undecoded.
  if (!file.entitiesDecoded && elements.some(hasEntityInSrc)) return undefined;
  for (const element of elements.sort((a, b) => a.start - b.start)) {
    rewriter.rewrite(element as unknown as OpeningElement, generateUid);
  }
  if (file.maxNames !== undefined && used > file.maxNames) return undefined;

  return rewriter.finish(id, file.importsAfter);
}

const separateNames = new Set(["AstroScript", "TSInterfaceDeclaration", "TSTypeAliasDeclaration"]);

/** Where ESTree keeps the types of a node that also holds values. */
const typeKeys = new Set(["returnType", "typeAnnotation", "typeArguments", "typeParameters"]);

/** `image.Image` and `{ Image: 1 }`, but not `{ Image }`, whose value is the variable. */
const isPropertyName = (node: Node, key: string) =>
  !node.computed &&
  ((key === "property" && node.type === "MemberExpression") ||
    (key === "key" && ["MethodDefinition", "Property", "PropertyDefinition"].includes(node.type)));

const hasEntityInSrc = (element: Node) =>
  (element as unknown as OpeningElement).attributes.some(
    ({ name, value }) => name?.name === "src" && String(value?.value).includes("&")
  );
