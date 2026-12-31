import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { rolldown } from "rolldown";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import microImageReact from "./vite";

let root: string;

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "micro-image-react-"));
});

afterAll(async () => {
  await rm(root, { recursive: true, force: true });
});

async function bundle(code: string, options?: Parameters<typeof microImageReact>[0]) {
  const input = join(root, "page.tsx");
  await writeFile(input, code);
  const build = await rolldown({
    input,
    external: () => true,
    transform: { jsx: "preserve" },
    plugins: [microImageReact(options) as never],
  });
  const { output } = await build.generate({ format: "esm" });
  await build.close();
  return output[0].code;
}

describe("in a bundler", () => {
  it("rewrites a TypeScript file through the bundler's own parser", async () => {
    const code = await bundle(`import Image from "@micro-image/image";
export const hero = (alt: string) => <Image src="./hero.jpg" alt={alt} />;`);

    expect(code).toContain(`./hero.jpg?micro"`);
    expect(code).not.toMatch(/src="\.\/hero\.jpg"/);
  });

  it("still resolves a shadowed name, which needs Babel", async () => {
    const code = await bundle(`import Image from "@micro-image/image";
export const hero = <Image src="./hero.jpg" />;
export const other = (Image: any) => <Image src="./other.jpg" />;`);

    expect(code).toContain(`./hero.jpg?micro"`);
    expect(code).not.toContain("./other.jpg?micro");
  });

  // A framework that splits a route loads its file again under a query, and compiles
  // the page's component from that second copy.
  it.each(["?tsr-split=component", "?route-chunk=main"])(
    "rewrites the copy of a route loaded as page.tsx%s",
    async (query) => {
      const file = join(root, "page.tsx");
      await writeFile(
        file,
        `import Image from "@micro-image/react";
export const hero = (alt: string) => <Image src="./hero.jpg" alt={alt} />;
export const other = (Image: any) => <Image src="./other.jpg" />;`
      );
      const build = await rolldown({
        input: file + query,
        external: (id) => !id.startsWith(file),
        transform: { jsx: "preserve" },
        plugins: [
          {
            name: "route-splitter",
            resolveId: (id) => (id === file + query ? id : null),
            load: async (id) =>
              id === file + query
                ? { code: await readFile(file, "utf8"), moduleType: "tsx" as const }
                : null,
          },
          microImageReact() as never,
        ],
      });
      const { output } = await build.generate({ format: "esm" });
      await build.close();

      expect(output[0].code).toContain(`./hero.jpg?micro"`);
      expect(output[0].code).not.toContain("./other.jpg?micro");
    }
  );

  it("leaves a file that does not name the package as written", async () => {
    const code = await bundle(`import Image from "next/image";
export const hero = <Image src="./hero.jpg" />;`);

    expect(code).not.toContain("?micro");
  });

  describe("told which import is the component", () => {
    const images = [{ module: "@micro-image/preact", name: "default" }];

    it.each([
      ["the bundler's parser", ""],
      ["Babel", "export const other = (Image: any) => <Image />;"],
    ])("rewrites that import and no other, through %s", async (_, rest) => {
      const page = (module: string) => `import Image from "${module}";
export const hero = <Image src="./hero.jpg" />;
${rest}`;

      expect(await bundle(page("@micro-image/preact"), { images })).toContain(`./hero.jpg?micro"`);
      expect(await bundle(page("@micro-image/image"), { images })).not.toContain("?micro");
      expect(await bundle(page("@micro-image/preact"))).not.toContain("?micro");
    });
  });
});
