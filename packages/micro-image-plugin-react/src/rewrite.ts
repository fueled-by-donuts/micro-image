import MagicString from "magic-string";

/** One import that is the component, whatever local name a file gives it. */
export interface ImageExport {
  module: string;
  /** The exported name, `default` for a default export. */
  name: string;
}

/** `@micro-image/next` and `@micro-image/react` re-export the React component. */
export const reactImages: ImageExport[] = [
  { module: "@micro-image/image", name: "default" },
  { module: "@micro-image/next", name: "default" },
  { module: "@micro-image/next/server", name: "default" },
  { module: "@micro-image/react", name: "default" },
];

export interface TransformResult {
  code: string;
  map: ReturnType<MagicString["generateMap"]>;
}

/** Whether a module holds TypeScript. Its id may end in a query a framework added. */
export const isTypeScript = (id: string) => /\.tsx(?:\?|$)/.test(id);

/** Raster formats sharp reads and the proxy serves. SVG has no pixels to size. */
const rasterExtension = String.raw`\.(?:avif|gif|jpe?g|png|tiff?|webp)`;
const rasterSource = new RegExp(`${rasterExtension}$`, "i");

/** A relative path to an image file, the only `src` an adapter hands to the build core. */
export const isLocalRaster = (source: string) =>
  /^\.{1,2}\//.test(source) && rasterSource.test(source);

/** A quoted relative raster path, written out in full. */
const quotedSource = new RegExp(
  String.raw`(["'])\.{1,2}\/(?:(?!\1)[^&])*${rasterExtension}\1`,
  "i"
);

/**
 * A quoted relative path holding an `&`, or one whose leading dots or slash may
 * be written as entities. JSX decodes `src="&#46;/a.jpg"` to `./a.jpg`.
 */
const quotedEntity = /(["'])(?:\.{0,2}&|\.{1,2}\/(?:(?!\1)[^&])*&)/;

/**
 * False when the file provably holds no element to rewrite, so it need not be
 * parsed. An element is rewritten only if the file names the package and its
 * `src` is a quoted string that reads as a relative raster path.
 */
export const mayRewrite = (code: string, images: ImageExport[]) =>
  images.some((image) => code.includes(image.module)) &&
  (quotedSource.test(code) || quotedEntity.test(code));

/** The parts of a JSX opening element read here, which Babel and ESTree parsers share. */
export interface OpeningElement {
  name: { type: string; end?: number | null };
  typeArguments?: { end?: number | null } | null;
  attributes: Array<{
    type: string;
    start?: number | null;
    end?: number | null;
    name?: { name: unknown };
    value?: { type: string; value?: unknown } | null;
  }>;
}

/** Collects the rewrites of one file. The caller has proved each element is an `<Image>`. */
export class Rewriter {
  readonly #code: string;
  readonly #output: MagicString;
  readonly #importsBySource = new Map<string, string>();

  constructor(code: string) {
    this.#code = code;
    this.#output = new MagicString(code);
  }

  /** `generateUid` returns a name the file does not use, a new one on every call. */
  rewrite(element: OpeningElement, generateUid: () => string): void {
    const { attributes } = element;
    // A spread can carry its own `src` or `_micro`, and the component would
    // take it over the build's. What it holds is only known at runtime.
    if (attributes.some((attribute) => attribute.type === "JSXSpreadAttribute")) return;

    const named = (name: string) => attributes.filter((attribute) => attribute.name?.name === name);
    // Someone already passed metadata by hand.
    if (named("_micro").length > 0) return;
    const srcAttributes = named("src");
    if (srcAttributes.length !== 1) return;
    const srcAttribute = srcAttributes[0];

    const value = srcAttribute.value;
    // Babel says StringLiteral where ESTree says Literal
    if (value?.type !== "StringLiteral" && value?.type !== "Literal") return;
    const source = value.value;
    if (typeof source !== "string" || !isLocalRaster(source)) return;

    let local = this.#importsBySource.get(source);
    if (!local) {
      local = generateUid();
      this.#importsBySource.set(source, local);
    }

    // `src` goes, because a written `src` would win over `_micro.src`. The
    // relative path is the file on disk, not a URL the proxy can fetch.
    this.#output.remove(removalStart(this.#code, srcAttribute.start!), srcAttribute.end!);
    // After any type arguments, which sit between the name and the props.
    const afterName = element.typeArguments?.end ?? element.name.end!;
    this.#output.appendLeft(afterName, ` _micro={${local}}`);
  }

  /**
   * `importsAfter` is the end of what has to stay first: a directive such as "use
   * client", or the fence that opens a frontmatter. 0 when there is neither.
   */
  finish(id: string, importsAfter: number): TransformResult | null {
    if (this.#importsBySource.size === 0) return null;

    const imports = [...this.#importsBySource]
      .map(([source, local]) => `import ${local} from ${JSON.stringify(`${source}?micro`)};\n`)
      .join("");
    const pragma = pragmaEnd(this.#code, importsAfter);
    if (pragma > 0) this.#output.appendRight(pragma, `\n${imports}`);
    else if (importsAfter === 0) this.#output.prepend(imports);
    else this.#output.appendRight(importsAfter, `\n${imports}`);

    return {
      code: this.#output.toString(),
      map: this.#output.generateMap({ source: id, hires: true }),
    };
  }
}

/**
 * End of the comments at `start`, when one is a JSX pragma such as
 * `@jsxImportSource preact`, or 0. Compilers ignore a pragma that follows an import.
 */
function pragmaEnd(code: string, start: number): number {
  const [comments] = code.slice(start).match(/^(?:[\s;]|\/\/.*|\/\*[\s\S]*?\*\/)*/)!;
  return comments.includes("@jsx") ? start + comments.trimEnd().length : 0;
}

/**
 * Where to cut an attribute from: the whitespace before it goes too, unless the
 * line above may end in a `//` comment, which would then swallow what follows.
 */
function removalStart(code: string, index: number): number {
  let start = index;
  while (start > 0 && /\s/.test(code[start - 1])) start--;
  const lineStart = code.lastIndexOf("\n", start - 1) + 1;
  return code.slice(lineStart, start).includes("//") ? index : start;
}
