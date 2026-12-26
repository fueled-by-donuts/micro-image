import { describe, expect, it } from "vitest";
import { transformAstro } from "./rewrite-astro";

const run = (code: string) => transformAstro(code, "/app/src/pages/index.astro")?.code ?? null;
const ours = `import { Image } from "@micro-image/astro/components";`;

describe("rewrites", () => {
  it("hoists the import into the frontmatter and passes it as _micro", () => {
    expect(
      run(`---
${ours}
---
<main><Image src="./hero.jpg" alt="Hero" /></main>`)
    ).toBe(`---
import _micro from "./hero.jpg?micro";

${ours}
---
<main><Image _micro={_micro} alt="Hero" /></main>`);
  });

  it("follows a rename, next to Astro's own Image", () => {
    const out = run(`---
import { Image } from "astro:assets";
import { Image as Micro } from "@micro-image/astro/components";
import hero from "./hero.jpg";
---
<Image src={hero} alt="" /><Micro src="./hero.jpg" />`);

    expect(out).toContain(`<Image src={hero} alt="" /><Micro _micro={_micro} />`);
  });

  it("allows Astro's own Image to be the renamed one", () => {
    const out = run(`---
${ours}
import { Image as AstroImage } from "astro:assets";
---
<Image src="./hero.jpg" /><AstroImage src={hero} alt="" />`);

    expect(out).toContain(`<Image _micro={_micro} /><AstroImage src={hero} alt="" />`);
  });

  it("reaches an element inside an expression", () => {
    const out = run(`---
${ours}
---
{[1, 2].map((n) => <Image src="./hero.jpg" alt={String(n)} />)}`);

    expect(out).toContain(`<Image _micro={_micro} alt={String(n)} />`);
  });

  it("does not take a name the file uses, such as an explicit import", () => {
    const out = run(`---
${ours}
import _micro from "./portrait.jpg?micro";
---
<Image _micro={_micro} /><Image src="./hero.jpg" />`);

    expect(out).toContain(`import _micro2 from "./hero.jpg?micro";`);
    expect(out).toContain(`<Image _micro={_micro} /><Image _micro={_micro2} />`);
  });

  it.each([
    ["the browser's Image in a script", "", `<script>const i = new Image();</script>`],
    ["the type of a prop", "type P = ComponentProps<typeof Image>;", ""],
    ["a type annotation", "const p = {} as ComponentProps<typeof Image>;", ""],
    ["a property", "const o = { Image: 1 }; o.Image;", ""],
    ["an ampersand elsewhere", `const q = parts.join("&");`, `<p title="&copy; me">Hi</p>`],
  ])("is not put off by %s", (_, frontmatter, template) => {
    const out = run(`---\n${ours}\n${frontmatter}\n---\n<Image src="./hero.jpg" />${template}`);

    expect(out).toContain(`<Image _micro={_micro} />${template}`);
  });

  it("counts characters outside the BMP the way JavaScript does", () => {
    const out = run(`---
${ours}
const wave = "👋";
---
👋 {wave} <Image src="./hero.jpg" />`);

    expect(out).toContain(`👋 {wave} <Image _micro={_micro} />`);
  });
});

describe("leaves alone what it cannot prove", () => {
  it.each([
    ["Astro's own Image", `import { Image } from "astro:assets";`, `<Image src="./a.jpg" />`],
    ["a name shadowed in an expression", ours, `{[X].map((Image) => <Image src="./a.jpg" />)}`],
    ["a name used as a value", `${ours}\nconst Other = Image;`, `<Image src="./a.jpg" />`],
    ["a name declared from an object", ours, `{[x].map(({ Image }) => <Image src="./a.jpg" />)}`],
    ["an entity in the path", ours, `<Image src="./a&amp;b.jpg" />`],
    ["a type import", ours.replace("import", "import type"), `<Image src="./a.jpg" />`],
    ["a remote URL", ours, `<Image src="https://x.com/a.jpg" width={1} height={1} />`],
    ["an expression", ours, `<Image src={"./a.jpg"} />`],
    ["a spread", ours, `<Image src="./a.jpg" {...Astro.props} />`],
    ["an SVG", ours, `<Image src="./a.svg" />`],
  ])("%s", (_, frontmatter, template) => {
    expect(run(`---\n${frontmatter}\n---\n${template}`)).toBeNull();
  });

  it("a file with no frontmatter", () => {
    expect(run(`<Image src="./a.jpg" /> @micro-image/astro/components`)).toBeNull();
  });
});
