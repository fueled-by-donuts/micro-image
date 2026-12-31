import { describe, expect, it } from "vitest";
import { transformVue } from "./rewrite-vue";

const run = (code: string) => transformVue(code, "/app/src/page.vue")?.code ?? null;
const ours = `import Image from "@micro-image/vue";`;
const sfc = (script: string, template: string, attributes = "setup") =>
  `<script ${attributes}>\n${script}\n</script>\n\n<template>\n${template}\n</template>\n`;

describe("rewrites", () => {
  it("hoists the import into the script and passes it as _micro", () => {
    expect(run(sfc(ours, `<main><Image src="./hero.jpg" alt="Hero" /></main>`))).toBe(
      sfc(
        `import _micro from "./hero.jpg?micro";\n${ours}`,
        `<main><Image :_micro="_micro" alt="Hero" /></main>`
      )
    );
  });

  it("imports a file once, and each file under its own name", () => {
    const out = run(
      sfc(
        ours,
        `<Image src="./a.jpg" /><p><Image src='../b.png' /></p><Image alt="" src="./a.jpg" />`
      )
    );

    expect(out).toContain(
      `import _micro from "./a.jpg?micro";\nimport _micro2 from "../b.png?micro";`
    );
    expect(out).toContain(
      `<Image :_micro="_micro" /><p><Image :_micro="_micro2" /></p><Image alt="" :_micro="_micro" />`
    );
  });

  it("does not take a name the file uses, such as an explicit import", () => {
    const out = run(
      sfc(
        `${ours}\nimport _micro from "./b.jpg?micro";`,
        `<Image :_micro="_micro" /><Image src="./a.jpg" />`
      )
    );

    expect(out).toContain(`import _micro2 from "./a.jpg?micro";`);
    expect(out).toContain(`<Image :_micro="_micro" /><Image :_micro="_micro2" />`);
  });

  it.each([
    ["a rename", `import Photo from "@micro-image/vue";`, "Photo"],
    ["a named default", `import { default as Photo } from "@micro-image/vue";`, "Photo"],
    ["a tag in kebab case", `import MicroImage from "@micro-image/vue";`, "micro-image"],
    ["another component's Image", `${ours}\nimport { Image as Other } from "ui";`, "Image"],
  ])("follows %s", (_, script, tag) => {
    expect(run(sfc(script, `<${tag} src="./a.jpg" />`))).toContain(`<${tag} :_micro="_micro" />`);
  });

  it.each([
    ["a loop", `<Image v-for="n in 3" :key="n" src="./a.jpg" />`],
    ["a slot", `<Card v-slot="{ item }"><Image src="./a.jpg" :alt="item" /></Card>`],
    ["a condition", `<template v-if="on"><Image src="./a.jpg" /></template>`],
    [
      "a name that only contains the component's",
      `<li v-for="heroImage in Images"><Image src="./a.jpg" /></li>`,
    ],
    ["characters outside the BMP", `<p>👋</p><Image src="./a.jpg" />`],
  ])("reaches an element in %s", (_, template) => {
    expect(run(sfc(ours, template))).toContain(
      template.replace(`src="./a.jpg"`, `:_micro="_micro"`)
    );
  });

  it("reads TypeScript, and a second script block", () => {
    const code = `<script lang="ts">export type A = 1;</script>\n${sfc(
      `import Image, { type ImageProps } from "@micro-image/vue";\nconst p = {} as ImageProps;`,
      `<Image src="./a.jpg" />`,
      `setup lang="ts"`
    )}`;

    expect(run(code)).toContain(`<script setup lang="ts">\nimport _micro from "./a.jpg?micro";`);
  });
});

describe("leaves alone what it cannot prove", () => {
  const image = `<Image src="./a.jpg" />`;

  it.each([
    ["another component", `import Image from "./Image.vue"; // not @micro-image/vue`, image],
    ["a globally registered name", `import { ImageCacheProvider } from "@micro-image/vue";`, image],
    ["a type import", ours.replace("import", "import type"), image],
    ["a name a slot declares", ours, `<Card v-slot="{ Image }">${image}</Card>`],
    ["a name a loop declares", ours, `<p v-for="Image in list">${image}</p>`],
    [
      "a name a loop on the element declares",
      ours,
      `<Image v-for="Image in list" src="./a.jpg" />`,
    ],
    [
      "a tag that two names answer to",
      `import myImage from "@micro-image/vue";\nimport MyImage from "./MyImage.vue";`,
      `<myImage src="./a.jpg" />`,
    ],
    ["an element Vue prints as written", ours, `<p v-pre>${image}</p>`],
    ["a comment", ours, `<!-- ${image} -->`],
    ["a dynamic component", ours, `<component :is="Image" src="./a.jpg" />`],
    ["a component named by is", ours, `<Image is="vue:other" src="./a.jpg" />`],
    ["a bound src", ours, `<Image :src="'./a.jpg'" />`],
    ["a written and a bound src", ours, `<Image src="./a.jpg" :src="b" />`],
    ["a bound object", ours, `<Image src="./a.jpg" v-bind="props" />`],
    ["a dynamic argument", ours, `<Image src="./a.jpg" :[name]="b" />`],
    ["metadata passed by hand", ours, `<Image src="./a.jpg" :_micro="hero" />`],
    ["an entity in the path", ours, `<Image src="./a&amp;b.jpg" /><p title="./c.jpg" />`],
    ["a remote URL", ours, `<Image src="https://x.com/a.jpg" /><p title="./c.jpg" />`],
    ["an SVG", ours, `<Image src="./a.svg" /><p title="./c.jpg" />`],
    ["a script that does not parse", `${ours}\nconst = 1;`, image],
  ])("%s", (_, script, template) => {
    expect(run(sfc(script, template))).toBeNull();
  });

  it("a component registered without script setup", () => {
    expect(run(sfc(`${ours}\nexport default { components: { Image } };`, image, ""))).toBeNull();
  });

  it("a template in another language", () => {
    expect(
      run(
        `<script setup>\n${ours}\n</script>\n<template lang="pug">\nImage(src="./a.jpg")\n</template>`
      )
    ).toBeNull();
  });
});
