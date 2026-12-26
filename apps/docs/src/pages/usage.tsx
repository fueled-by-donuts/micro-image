import type { PageWithLayout } from "./_app";
import CodeBlock from "../components/code-block.component";
import { A, Code, Contents, H2, P, PageHeader, Table } from "../components/prose.component";
import PropsFigure from "../figures/props-figure";
import docsLayout, { type Sections } from "../layouts/docs";

const sections = {
  src: "A File or a URL",
  size: "Set the Width with Your Layout",
  first: "Load the First Photo Early",
  crop: "Crop or Fit",
  quality: "Change the Quality, the Format or the Blur",
  props: "Props",
} satisfies Sections;

const Usage: PageWithLayout = () => (
  <>
    <PageHeader title="Usage">
      <p>
        An image needs a <Code>src</Code> and an <Code>alt</Code>. The other props are the same in
        Next.js, Astro and React, and you can try them here.
      </p>
    </PageHeader>
    <PropsFigure />
    <Contents sections={sections} />

    <H2 id="src">{sections.src}</H2>
    <P>
      In Next.js and Astro, <Code>src</Code> can be the path to a photo in your project. The build
      reads the photo, and fills in its URL and its shape:
    </P>
    <CodeBlock title="page.tsx" language="tsx">
      {`<Image src="./towers.jpg" alt="Sandstone towers" />`}
    </CodeBlock>
    <P>
      A photo on another site needs its full URL. So does every photo in{" "}
      <A href="/install#react">another React app</A>, which has no build plugin. The build can't
      read those, so you write the shape too:
    </P>
    <CodeBlock title="page.tsx" language="tsx">
      {`<Image src="https://example.com/towers.jpg" alt="Sandstone towers" width={3} height={2} />`}
    </CodeBlock>

    <H2 id="size">{sections.size}</H2>
    <P>
      An image fills the element around it. To make it smaller, make that element smaller, in CSS,
      the way you would for a paragraph. micro-image downloads a file for whatever width comes out.
    </P>
    <CodeBlock title="page.tsx" language="tsx">
      {`<div style={{ maxWidth: 400 }}>
  <Image src="./towers.jpg" alt="Sandstone towers" />
</div>`}
    </CodeBlock>

    <H2 id="first">{sections.first}</H2>
    <P>
      Images are lazy by default: the browser starts them once it has laid the page out, and leaves
      the ones far below the screen for later. For the photo at the top of the page, set{" "}
      <Code>loading="eager"</Code> and write <Code>sizes</Code>. The browser then asks for it while
      it is still reading the HTML.
    </P>
    <CodeBlock title="page.tsx" language="tsx">
      {`<Image
  src="./towers.jpg"
  alt="Sandstone towers"
  loading="eager"
  sizes="(min-width: 1024px) 960px, 100vw"
/>`}
    </CodeBlock>
    <P>
      This <Code>sizes</Code> says the photo is 960 pixels wide on a window of at least 1024, and as
      wide as the window below that. It has to match your CSS.{" "}
      <A href="/how-it-works#html">How It Works</A> shows what each combination costs.
    </P>
    <P>
      If you leave <Code>sizes</Code> out of an eager image, the React component measures the box in
      JavaScript before it asks for a file. Astro sends no script that could measure it, so the
      browser downloads a file as wide as the window.
    </P>

    <H2 id="crop">{sections.crop}</H2>
    <P>
      For a box of another shape than the photo's, set <Code>width</Code> and <Code>height</Code>.
      This one is square:
    </P>
    <CodeBlock title="page.tsx" language="tsx">
      {`<Image src="./towers.jpg" alt="Sandstone towers" width={1} height={1} objectFit="cover" />`}
    </CodeBlock>
    <P>
      <Code>objectFit</Code> decides how the photo fills it. <Code>cover</Code> fills the box and
      crops the photo. <Code>contain</Code> shows all of it and leaves bands. The default,{" "}
      <Code>none</Code>, draws the photo as wide as the box: one that is too tall is cropped, and
      one that is too short leaves bands.
    </P>

    <H2 id="quality">{sections.quality}</H2>
    <P>
      <Code>generatorOptions</Code> goes to the proxy with every request. Leave out what you don't
      need: without a quality the proxy uses 50 for AVIF and 75 for WebP and JPEG, and without a
      format it picks one the browser can show.
    </P>
    <CodeBlock title="page.tsx" language="tsx">
      {`<Image
  src="./towers.jpg"
  alt="Sandstone towers"
  generatorOptions={{ quality: 30, blur: 10 }}
/>`}
    </CodeBlock>
    <P>
      To change them for every image, set them where you name the proxy. An image's own options win:
    </P>
    <CodeBlock title="app.tsx" language="tsx">
      {`<ImageCacheProvider
  cacheProxyUrl="https://images.example.com/cache"
  defaultGeneratorOptions={{ quality: 60 }}
>`}
    </CodeBlock>

    <H2 id="props">{sections.props}</H2>
    <Table
      wrap
      head={["Prop", "Value", "What it does"]}
      rows={[
        [
          "`src`",
          "string",
          "A full URL, or in Next.js and Astro a path such as `./towers.jpg`. Required.",
        ],
        [
          "`width`",
          "number",
          "With `height`, the shape of the box. Required when `src` is a URL. It doesn't set the size.",
        ],
        ["`height`", "number", "The other half of the shape."],
        [
          "`alt`",
          "string",
          "What the photo shows, for people who can't see it. Empty by default, which marks it as decoration.",
        ],
        [
          "`objectFit`",
          "`none`, `cover` or `contain`",
          "How the photo fills a box of another shape. The default is `none`.",
        ],
        [
          "`loading`",
          "`lazy` or `eager`",
          "`eager` is for a photo that is on screen when the page opens. The default is `lazy`.",
        ],
        [
          "`sizes`",
          "string",
          "How wide the image is on the page. Write it for an eager image, and leave it out for a lazy one.",
        ],
        [
          "`generatorOptions`",
          "object",
          "`quality` from 1 to 100, `format`, and `blur` from 1 to 50.",
        ],
      ]}
    />
    <P>
      <Code>ImageCacheProvider</Code> takes <Code>cacheProxyUrl</Code>,{" "}
      <Code>defaultGeneratorOptions</Code>, and <Code>provider</Code>, which you need only for{" "}
      <A href="/providers">ipx or imgproxy</A>. Astro has no provider: the three are options of{" "}
      <Code>microImage()</Code> in <Code>astro.config.mjs</Code>.
    </P>
  </>
);

Usage.getLayout = docsLayout({
  title: "Usage",
  description:
    "Every prop of micro-image's image component, with a live example to change them on.",
  wide: true,
});

export default Usage;
