import { parse } from "@babel/parser";
import traverse, { type NodePath } from "@babel/traverse";
import {
  isTypeScript,
  mayRewrite,
  reactImages,
  Rewriter,
  type ImageExport,
  type TransformResult,
} from "./rewrite";

export type { TransformResult } from "./rewrite";

/**
 * Rewrites `<Image src="./hero.jpg" />` into `<Image _micro={meta} />` with
 * `import meta from "./hero.jpg?micro"` hoisted, where `Image` provably is the
 * default export of one of `images`. Returns null when nothing was rewritten.
 * The component merges any written prop over `_micro` (ADR 0006).
 *
 * Precision over recall: every check that fails leaves the element as written. It
 * still renders if its size was written too. If not, the component throws and says
 * what to change.
 */
export function transformReact(
  code: string,
  id: string,
  images: ImageExport[] = reactImages
): TransformResult | null {
  if (!mayRewrite(code, images)) return null;

  let ast: ReturnType<typeof parse>;
  try {
    ast = parse(code, {
      sourceType: "module",
      plugins: isTypeScript(id) ? ["jsx", "typescript"] : ["jsx"],
    });
  } catch {
    // Not valid, or a syntax this does not enable. The bundler reports the first
    // and may well compile the second.
    return null;
  }

  const rewriter = new Rewriter(code);
  traverse(ast, {
    JSXOpeningElement(path) {
      const name = path.node.name;
      if (name.type !== "JSXIdentifier") return;
      if (!isImageBinding(path, name.name, images)) return;
      rewriter.rewrite(path.node, () => path.scope.getProgramParent().generateUid("micro"));
    },
  });

  return rewriter.finish(id, ast.program.directives.at(-1)?.end ?? 0);
}

/**
 * True when `name` at this element resolves, through the parser's own scope
 * analysis, to an import of one of `images` and is never reassigned. A local
 * shadow, a re-export through a barrel, or a wrapper all fail this, by design.
 */
function isImageBinding(path: NodePath, name: string, images: ImageExport[]): boolean {
  const binding = path.scope.getBinding(name);
  // Not `binding.constant`: since Babel 8.1.7 that is false for every import, because
  // the module that exports a binding can change it.
  if (!binding || binding.kind !== "module" || binding.constantViolations.length > 0) return false;

  const specifier = binding.path;
  const isDefault =
    specifier.isImportDefaultSpecifier() ||
    (specifier.isImportSpecifier() &&
      specifier.node.imported.type === "Identifier" &&
      specifier.node.imported.name === "default");
  if (!isDefault) return false;

  const declaration = specifier.parentPath;
  if (!declaration?.isImportDeclaration()) return false;
  const { value } = declaration.node.source;
  return images.some((image) => image.module === value);
}
