import {
  isLocalRaster,
  mayRewrite,
  type ImageExport,
  type TransformResult,
} from "@micro-image/plugin-react";
import MagicString from "magic-string";
import type { Plugin } from "vite";
import { babelParse, parse, type SFCScriptBlock, type SFCTemplateBlock } from "vue/compiler-sfc";

const images: ImageExport[] = [{ module: "@micro-image/vue", name: "default" }];

type Root = NonNullable<SFCTemplateBlock["ast"]>;
type Child = Root["children"][number];
type Element = Extract<Child, { tag: string }>;
type Attribute = Extract<Element["props"][number], { value: unknown }>;

// The compiler's own enums, which `vue/compiler-sfc` does not export.
const elementNode = 1;
const attributeNode = 6;
const componentTag = 1;

/**
 * Points `<Image src="./hero.jpg">` at the `?micro` loader, in one .vue file.
 *
 * A template reaches a component imported in `<script setup>` by its name, and an
 * import cannot be reassigned. So a tag is the import when no other name in the
 * scripts could answer to it and no slot or loop around it declares that name.
 * Everything else, such as `components: { Image }`, is left as written.
 */
export function transformVue(code: string, id: string): TransformResult | null {
  if (!mayRewrite(code, images)) return null;

  const { descriptor, errors } = parse(code, { filename: id, sourceMap: false });
  const { script, scriptSetup, template } = descriptor;
  // Vue's own plugin reports the errors.
  if (errors.length > 0 || !scriptSetup || !template?.ast) return null;

  const components = importedNames(scriptSetup);
  if (components.size === 0) return null;
  const scriptNames = identifiersIn(`${script?.content ?? ""}\n${scriptSetup.content}`);

  const isImage = (tag: string, shadows: Set<string>) => {
    const candidates = namesFor(tag).filter((name) => scriptNames.has(name));
    return candidates.length === 1 && components.has(candidates[0]) && !shadows.has(candidates[0]);
  };

  const output = new MagicString(code);
  const importsBySource = new Map<string, string>();
  let counter = 0;
  const unusedName = () => {
    let name: string;
    do {
      counter++;
      name = counter === 1 ? "_micro" : `_micro${counter}`;
    } while (code.includes(name));
    return name;
  };

  const visit = (nodes: Child[], outerShadows: Set<string>) => {
    for (const node of nodes) {
      if (node.type !== elementNode) continue;
      const element = node as Element;
      const shadows = new Set([...outerShadows, ...namesInScopes(element)]);
      visit(element.children, shadows);

      // Inside `v-pre` nothing is a component.
      if (element.tagType !== componentTag || !isImage(element.tag, shadows)) continue;
      const src = localSource(element);
      if (!src) continue;

      const source = src.value!.content;
      let local = importsBySource.get(source);
      if (!local) {
        local = unusedName();
        importsBySource.set(source, local);
      }
      // `src` goes, because a written `src` would win over `_micro.src`. The
      // relative path is the file on disk, not a URL the proxy can fetch.
      output.overwrite(src.loc.start.offset, src.loc.end.offset, `:_micro="${local}"`);
    }
  };
  visit(template.ast.children, new Set());
  if (importsBySource.size === 0) return null;

  const imports = [...importsBySource]
    .map(([source, local]) => `\nimport ${local} from ${JSON.stringify(`${source}?micro`)};`)
    .join("");
  output.appendLeft(scriptSetup.loc.start.offset, imports);

  return {
    code: output.toString(),
    map: output.generateMap({ source: id, hires: true }),
  };
}

/** The local names `<script setup>` gives the component. */
function importedNames({ content, lang }: SFCScriptBlock): Set<string> {
  const names = new Set<string>();
  let body: ReturnType<typeof babelParse>["program"]["body"];
  try {
    body = babelParse(content, {
      sourceType: "module",
      plugins: [
        ...(lang === "ts" || lang === "tsx" ? (["typescript"] as const) : []),
        ...(lang === "jsx" || lang === "tsx" ? (["jsx"] as const) : []),
      ],
    }).program.body;
  } catch {
    return names;
  }
  for (const node of body) {
    if (node.type !== "ImportDeclaration" || node.importKind === "type") continue;
    if (!images.some((image) => image.module === node.source.value)) continue;
    for (const specifier of node.specifiers) {
      const isDefault =
        specifier.type === "ImportDefaultSpecifier" ||
        (specifier.type === "ImportSpecifier" &&
          specifier.importKind !== "type" &&
          specifier.imported.type === "Identifier" &&
          specifier.imported.name === "default");
      if (isDefault) names.add(specifier.local.name);
    }
  }
  return names;
}

/** The names Vue looks a tag up by: `<my-image>` finds `myImage` and `MyImage`. */
function namesFor(tag: string): string[] {
  const camel = tag.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase());
  return [...new Set([tag, camel, camel.charAt(0).toUpperCase() + camel.slice(1)])];
}

const identifiersIn = (code: string) => new Set(code.match(/[\p{ID_Continue}$]+/gu));

/** Every name a `v-for` or `v-slot` on this element mentions, declared or only read. */
function namesInScopes({ props }: Element): Set<string> {
  const names = new Set<string>();
  for (const prop of props) {
    if (prop.type === attributeNode || (prop.name !== "for" && prop.name !== "slot")) continue;
    for (const name of identifiersIn(prop.exp?.loc.source ?? "")) names.add(name);
  }
  return names;
}

/** The element's `src`, if it is the only thing that can set it and names an image file. */
function localSource({ props }: Element): Attribute | undefined {
  let src: Attribute | undefined;
  for (const prop of props) {
    if (prop.type === attributeNode) {
      const attribute = prop as Attribute;
      // Metadata passed by hand, or `is="vue:other"`, which renders another component.
      if (attribute.name === "_micro" || attribute.name === "is") return undefined;
      if (attribute.name !== "src") continue;
      if (src) return undefined;
      src = attribute;
    } else if (prop.name === "bind" || prop.name === "model") {
      const { arg } = prop;
      // `v-bind="props"` and `:[name]` can hold a `src` that is only known at runtime.
      if (prop.name === "bind" && !arg) return undefined;
      if (!arg) continue;
      if (!("isStatic" in arg) || !arg.isStatic) return undefined;
      if (["src", "_micro", "is"].includes(arg.content)) return undefined;
    }
  }
  if (!src?.value || src.value.loc.source.includes("&")) return undefined;
  return isLocalRaster(src.value.content) ? src : undefined;
}

/**
 * A component, also under a query of a framework's, such as Nuxt's `?macro=true`. Vue's
 * plugin keeps one parse per file, so every copy has to hold the same rewrite. The parts
 * of a component (`?vue&type=style`) and its text (`?raw`) are something else.
 */
const componentId = /\.vue(?:\?(?!(?:.*&)?(?:vue|raw|url)(?:[&=]|$)).*)?$/;

export const rewriteVue = (): Plugin => ({
  name: "@micro-image/vue:rewrite",
  enforce: "pre",
  transform: {
    // Vue's own plugin compiles .vue files in a hook without an order.
    order: "pre",
    filter: {
      id: { include: componentId, exclude: /[\\/]node_modules[\\/]/ },
      code: images[0].module,
    },
    handler: transformVue,
  },
});
