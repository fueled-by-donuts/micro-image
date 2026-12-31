import { parseAst } from "rolldown/parseAst";
import { describe, expect, it, vi } from "vitest";
import { mayRewrite, reactImages } from "./rewrite";
import { transformReact } from "./transform";
import { transformUnshadowed, type Parse } from "./transform-unshadowed";

const parse: Parse = (code, options) => parseAst(code, options);
const id = "/app/page.tsx";
const importImage = `import Image from "@micro-image/image";`;

describe("mayRewrite", () => {
  it.each([
    ["does not name the package", `import Image from "next/image"; <Image src="./a.jpg" />;`],
    ["has no relative source", `${importImage} <Image src="https://x.com/a.jpg" />;`],
    ["has a relative path that is no raster", `${importImage} import a from "./a"; <Image />;`],
    ["has a relative path and a raster in two strings", `${importImage} f("./a", "b.jpg");`],
  ])("rules out a file that %s", (_, code) => {
    expect(mayRewrite(code, reactImages)).toBe(false);
    expect(transformReact(code, id)).toBeNull();
  });

  it.each([
    `src="./a.jpg"`,
    `src='../a.PNG'`,
    `src = "./it's.webp"`,
    `src="./a\nb.jpg"`,
    // JSX decodes entities, so each of these reads as a relative raster path
    `src="&#46;/a.jpg"`,
    `src=".&#47;a.jpg"`,
    `src=".&#x2e;/a.jpg"`,
    `src="./a.j&#112;g"`,
    `src="./a&amp;b.jpg"`,
  ])("keeps an element written as %s", (src) => {
    const code = `${importImage} <Image ${src} />;`;

    expect(mayRewrite(code, reactImages)).toBe(true);
    expect(transformReact(code, id)?.code).toContain("<Image _micro={_micro} />");
  });
});

describe("transformUnshadowed", () => {
  it.each([
    ["one image", `${importImage} <Image src="./a.jpg" alt="a" />;`],
    ["a directive", `"use client";\n${importImage}\n<Image src="./a.jpg" />;`],
    ["a JSX pragma", `/** @jsxImportSource preact */\n${importImage} <Image src="./a.jpg" />;`],
    [
      "a JSX pragma after a directive",
      `"use client"\n/** @jsxImportSource preact */\n${importImage} <Image src="./a.jpg" />;`,
    ],
    ["type arguments", `${importImage} <Image<Opts> src="./a.jpg" />;`],
    ["a rename", `import { default as Pic } from "@micro-image/image"; <Pic src="./a.jpg" />;`],
    ["characters outside the BMP", `${importImage} const a = "😀é"; <Image src="./😀.jpg" />;`],
    [
      "a repeated source and a nested image",
      `${importImage} <><Image src="./b.jpg" /><Image a={<Image src="./a.jpg" />} src="./b.jpg" /></>;`,
    ],
    [
      "nine sources",
      `${importImage} <>${Array.from({ length: 9 }, (_, i) => `<Image src="./${i}.jpg" />`).join("")}</>;`,
    ],
  ])("writes what Babel's analysis writes for %s", (_, code) => {
    const result = transformUnshadowed(code, id, parse);

    expect(result?.code).toContain("?micro");
    expect(result?.code).toBe(transformReact(code, id)?.code);
    expect(result?.map).toEqual(transformReact(code, id)?.map);
  });

  it("returns null when the file does not import the component", () => {
    const code = `import { ImageCacheProvider } from "@micro-image/image"; <Image src="./a.jpg" />;`;

    expect(transformUnshadowed(code, id, parse)).toBeNull();
  });

  it.each([
    ["a shadow", `${importImage} function F(Image) { return <Image src="./a.jpg" />; }`],
    ["an assignment", `${importImage} Image = null; <Image src="./a.jpg" />;`],
    ["a second reference", `${importImage} const x = Image; <Image src="./a.jpg" />;`],
    ["a type import", `import type Image from "@micro-image/image"; <Image src="./a.jpg" />;`],
    ["a name the import would take", `${importImage} const _micro = 1; <Image src="./a.jpg" />;`],
    ["an escaped identifier", `${importImage} const \\u005fmicro = 1; <Image src="./a.jpg" />;`],
    ["an entity in a source", `${importImage} <Image src="./a&amp;b.jpg" />;`],
    ["a syntax error", `${importImage} <Image src="./a.jpg" `],
    [
      "more sources than it can name",
      `${importImage} <>${Array.from({ length: 10 }, (_, i) => `<Image src="./${i}.jpg" />`).join("")}</>;`,
    ],
  ])("leaves %s to Babel", (_, code) => {
    expect(transformUnshadowed(code, id, parse)).toBeUndefined();
  });

  it("leaves the file to Babel when the bundler cannot parse it", () => {
    const refuses = vi.fn<Parse>(() => {
      throw new SyntaxError("no TypeScript here");
    });

    expect(transformUnshadowed(`${importImage} <Image src="./a.jpg" />;`, id, refuses)).toBe(
      undefined
    );
    expect(refuses).toHaveBeenCalledOnce();
  });
});
