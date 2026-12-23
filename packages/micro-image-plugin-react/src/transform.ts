import { parse } from "@babel/parser";
import traverse, { type NodePath } from "@babel/traverse";
import { imageModule, mayRewrite, Rewriter, type TransformResult } from "./rewrite";

export type { TransformResult } from "./rewrite";

/**
 * Rewrites `<Image src="./hero.jpg" />` into `<Image _micro={meta} />` with
 * `import meta from "./hero.jpg?micro"` hoisted, where `Image` provably is the
 * default export of `@micro-image/image`. Returns null when nothing was
 * rewritten. The component merges any written prop over `_micro` (ADR 0006).
 *
 * Precision over recall: every check that fails leaves the element as written.
 * The component still renders it; the only loss is the build-time metadata.
 */
export function transformReact(code: string, id: string): TransformResult | null {
  if (!mayRewrite(code)) return null;

  const ast = parse(code, {
    sourceType: "module",
    plugins: id.endsWith(".tsx") ? ["jsx", "typescript"] : ["jsx"],
  });

  const rewriter = new Rewriter(code);
  traverse(ast, {
    JSXOpeningElement(path) {
      const name = path.node.name;
      if (name.type !== "JSXIdentifier") return;
      if (!isImageBinding(path, name.name)) return;
      rewriter.rewrite(path.node, () => path.scope.getProgramParent().generateUid("micro"));
    },
  });

  return rewriter.finish(id, ast.program.directives.at(-1)?.end ?? 0);
}

/**
 * True when `name` at this element resolves, through the parser's own scope
 * analysis, to the default import of `@micro-image/image` and is never
 * reassigned. A local shadow, a re-export through a barrel, or a wrapper all
 * fail this, by design.
 */
function isImageBinding(path: NodePath, name: string): boolean {
  const binding = path.scope.getBinding(name);
  if (!binding || binding.kind !== "module" || !binding.constant) return false;

  const specifier = binding.path;
  const isDefault =
    specifier.isImportDefaultSpecifier() ||
    (specifier.isImportSpecifier() &&
      specifier.node.imported.type === "Identifier" &&
      specifier.node.imported.name === "default");
  if (!isDefault) return false;

  const declaration = specifier.parentPath;
  return (
    declaration?.isImportDeclaration() === true && declaration.node.source.value === imageModule
  );
}
