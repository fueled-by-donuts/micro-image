import { parse } from "@astrojs/compiler-rs";
import {
  mayRewrite,
  rewriteUnshadowed,
  type ImageExport,
  type Node,
  type TransformResult,
} from "@micro-image/plugin-react";
import type { Plugin } from "vite";

const images: ImageExport[] = [{ module: "@micro-image/astro/components", name: "Image" }];

/**
 * Points `<Image src="./hero.jpg">` at the `?micro` loader, in one .astro file.
 *
 * Astro's parser returns no scopes. So a file is rewritten only when the name it
 * gives the component is used for nothing else, which leaves nothing to shadow it.
 */
export function transformAstro(code: string, id: string): TransformResult | null {
  if (!mayRewrite(code, images)) return null;

  const { frontmatter, body } = (parse(code) as unknown as { ast: AstroRoot }).ast;
  if (!frontmatter) return null;

  return (
    rewriteUnshadowed(code, id, {
      images,
      statements: frontmatter.program.body,
      template: body,
      importsAfter: code.indexOf("---", frontmatter.start) + "---".length,
    }) ?? null
  );
}

interface AstroRoot {
  frontmatter: { start: number; program: { body: Node[] } } | null;
  body: Node[];
}

export const rewriteAstro = (): Plugin => ({
  name: "@micro-image/astro:rewrite",
  enforce: "pre",
  transform: {
    // Astro's own plugin compiles .astro files in a hook without an order.
    order: "pre",
    filter: { id: /\.astro$/, code: images[0].module },
    handler: transformAstro,
  },
});
