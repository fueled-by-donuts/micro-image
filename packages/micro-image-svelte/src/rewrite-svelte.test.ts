import { compile } from "svelte/compiler";
import { describe, expect, it } from "vitest";
import { transformSvelte } from "./rewrite-svelte";

const run = (code: string) => transformSvelte(code, "/app/src/routes/+page.svelte")?.code ?? null;
const ours = `import Image from "@micro-image/svelte";`;
const page = (script: string, template: string, attributes = "") =>
  `<script${attributes}>\n  ${script}\n</script>\n${template}`;

describe("rewrites", () => {
  it("hoists the import into the script and passes it as _micro", () => {
    expect(run(page(ours, `<main><Image src="./hero.jpg" alt="Hero" /></main>`))).toBe(`<script>
import _micro from "./hero.jpg?micro";

  ${ours}
</script>
<main><Image _micro={_micro} alt="Hero" /></main>`);
  });

  it("follows a rename, next to another Image", () => {
    const out = run(
      page(
        `import Image from "./Image.svelte";\nimport { default as Micro } from "@micro-image/svelte";`,
        `<Image src="./a.jpg" /><Micro src="./hero.jpg" />`
      )
    );

    expect(out).toContain(`<Image src="./a.jpg" /><Micro _micro={_micro} />`);
  });

  it("puts the import in the module script when the component is imported there", () => {
    const out = run(
      `<script module>\n${ours}\n</script>\n<script lang="ts">\nlet x: number = 1;\n</script>\n<Image src="./hero.jpg" />`
    );

    expect(out).toMatch(/^<script module>\nimport _micro from "\.\/hero\.jpg\?micro";/);
    expect(out).toContain(`<Image _micro={_micro} />`);
  });

  it("finds the instance script when a module script comes with it", () => {
    const out = run(
      `<script module>\nexport const a = 1;\n</script>\n${page(ours, `<Image src="./hero.jpg" />`)}`
    );

    expect(out).toContain(`<script>\nimport _micro from "./hero.jpg?micro";`);
  });

  it.each([
    ["an each block", `{#each [1] as n, i}`, `{/each}`],
    ["a snippet", `{#snippet hero(n)}`, `{/snippet}`],
    ["an if block", `{#if true}`, `{/if}`],
    ["another component", `<Card let:item>`, `</Card>`],
  ])("reaches an element inside %s", (_, open, close) => {
    const out = run(
      page(`${ours}\nimport Card from "./Card.svelte";`, `${open}<Image src='./a.jpg'/>${close}`)
    );

    expect(out).toContain(`${open}<Image _micro={_micro}/>${close}`);
  });

  it("does not take a name the file uses", () => {
    const out = run(
      page(
        `${ours}\nimport _micro from "./portrait.jpg?micro";`,
        `<Image {_micro} /><Image src="./a.jpg" />{#each [1] as n, _micro2}{_micro2}{/each}`
      )
    );

    expect(out).toContain(`import _micro3 from "./a.jpg?micro";`);
    expect(out).toContain(`<Image {_micro} /><Image _micro={_micro3} />`);
  });

  it("reads past a style that only a preprocessor understands", () => {
    const style = `<style lang="scss">$gap: 1px; // it's\nmain { p { margin: $gap; } }</style>`;
    const out = run(page(ours, `<Image src="./hero.jpg" />\n${style}`));

    expect(out).toContain(`<Image _micro={_micro} />\n${style}`);
  });

  it("finds that style after another one", () => {
    const style = `<style lang="scss">$gap: 1px; // it's</style>`;
    const out = run(`<!-- <style>x</style> -->${page(ours, `<Image src="./a.jpg" />${style}`)}`);

    expect(out).toContain(`<Image _micro={_micro} />${style}`);
  });

  it("decodes an entity in the path, and is not put off by one in a URL", () => {
    const remote = `<Image src="https://x.com/?a=1&b=2" width={1} height={1} />`;
    const out = run(page(ours, `<Image src="./a&amp;b.jpg" />${remote}`));

    expect(out).toContain(`import _micro from "./a&b.jpg?micro";`);
    expect(out).toContain(`<Image _micro={_micro} />${remote}`);
  });

  it("reads a file that starts with a byte order mark", () => {
    const code = page(ours, `<Image src="./hero.jpg" />`);

    expect(run(`\uFEFF${code}`)).toBe(run(code));
  });

  it.each([
    ["a type", "type P = ComponentProps<typeof Image>;", ""],
    ["a property", "const o = { Image: 1 }; o.Image;", ""],
    ["another component's member", "import * as UI from './ui';", `<UI.Image src="./a.jpg" />`],
  ])("is not put off by %s of the same name", (_, script, template) => {
    const out = run(
      page(`${ours}\n${script}`, `<Image src="./hero.jpg" />${template}`, ` lang="ts"`)
    );

    expect(out).toContain(`<Image _micro={_micro} />${template}`);
  });

  it("counts characters outside the BMP the way JavaScript does", () => {
    const out = run(page(`${ours}\nconst wave = "👋";`, `👋 {wave} <Image src="./hero.jpg" />`));

    expect(out).toContain(`👋 {wave} <Image _micro={_micro} />`);
  });

  it("keeps a comment between the attributes from swallowing what follows it", () => {
    const out = run(page(ours, `<Image\n  // the hero\n  src="./hero.jpg" alt="Hero" />`))!;

    expect(compile(out, { generate: "server" }).js.code).toContain("Hero");
  });
});

describe("leaves alone what it cannot prove", () => {
  it.each([
    ["another package's Image", `import Image from "./Image.svelte"; // @micro-image/svelte`, ""],
    ["a named import", `import { Image } from "@micro-image/svelte";`, ""],
    ["a name used as a value", `${ours}\nconst Other = Image;`, ""],
    ["an SVG", ours, `<Image src="./a.svg" />`],
    ["a remote URL", ours, `<Image src="https://x.com/a.jpg" width={1} height={1} />`],
    ["an expression", ours, `<Image src={"./a.jpg"} />`],
    ["an expression in the path", ours, `<Image src="./{name}.jpg" />`],
    ["a spread", ours, `<Image src="./a.jpg" {...$$props} />`],
    ["metadata passed by hand", `${ours}\nlet _micro;`, `<Image src="./a.jpg" bind:_micro />`],
    ["an each item", ours, `{#each [X] as Image}<Image src="./a.jpg" />{/each}`],
    ["an each index", ours, `{#each [X] as x, Image}<Image src="./a.jpg" />{/each}`],
    ["a destructured item", ours, `{#each [X] as { Image }}<Image src="./a.jpg" />{/each}`],
    ["a snippet's parameter", ours, `{#snippet s(Image)}<Image src="./a.jpg" />{/snippet}`],
    ["a snippet's name", ours, `<X>{#snippet Image()}{/snippet}<Image src="./a.jpg" /></X>`],
    ["a let directive", ours, `<X let:Image><Image src="./a.jpg" /></X>`],
    ["a renamed let directive", ours, `<X let:item={Image}><Image src="./a.jpg" /></X>`],
    ["an awaited value", ours, `{#await p then Image}<Image src="./a.jpg" />{/await}`],
    ["a caught error", ours, `{#await p}{:catch Image}<Image src="./a.jpg" />{/await}`],
    ["a const tag", ours, `{#if 1}{@const Image = X}<Image src="./a.jpg" />{/if}`],
    ["a dynamic component", ours, `<svelte:component this={Image} src="./a.jpg" />`],
  ])("%s", (_, script, template) => {
    expect(run(page(script, template || `<Image src="./a.jpg" />`))).toBeNull();
  });

  it("a type import", () => {
    const script = ours.replace("import", "import type");
    expect(run(page(script, `<Image src="./a.jpg" />`, ` lang="ts"`))).toBeNull();
  });

  it("a file with no script", () => {
    expect(run(`<Image src="./a.jpg" /> @micro-image/svelte`)).toBeNull();
  });

  it("a file Svelte cannot parse", () => {
    expect(run(page(ours, `<Image src="./a.jpg" />{#if`))).toBeNull();
    expect(run(page(ours, `<Image src="./a.jpg" />{#if <style>$a: 1</style>`))).toBeNull();
  });
});
