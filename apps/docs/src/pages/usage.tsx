import type { PageWithLayout } from "./_app";
import CodeBlock from "../components/code-block.component";
import { A, Code, H2, P, PageHeader, Table } from "../components/prose.component";
import PropsFigure from "../figures/props-figure";
import docsLayout, { type Sections } from "../layouts/docs";

const sections = {
  src: "A File or a URL",
  size: "Set the Width in CSS",
  class: "Style It with a Class",
  first: "Load the First Photo Early",
  crop: "Crop or Fit",
  quality: "Change the Quality, the Format or the Blur",
  props: "Props",
} satisfies Sections;

const Usage: PageWithLayout = () => (
  <>
    <PageHeader title="Usage">
      <p>
        Every image needs a <Code>src</Code> and an <Code>alt</Code>. The other props are optional,
        and are the same in every framework. In a Vue template, write <Code>objectFit</Code> as{" "}
        <Code>object-fit</Code>, and <Code>generatorOptions</Code> as <Code>generator-options</Code>
        . The class is <Code>className</Code> in React and Next.js, <Code>class</Code> in Astro,
        Vue, Svelte and Solid, and either in Preact.
      </p>
    </PageHeader>
    <PropsFigure />

    <H2 id="src">{sections.src}</H2>
    <P>
      <Code>src</Code> can be the path to a photo in your project. The build plugin fills in its
      URL, width and height:
    </P>
    <CodeBlock title="page.tsx" language="tsx">
      {`<Image src="./towers.jpg" alt="Sandstone towers" />`}
    </CodeBlock>
    <P>
      A photo on another site needs its full URL, a <Code>width</Code> and a <Code>height</Code>. So
      does every photo if you use{" "}
      <A href="/install#react">the React package without the build plugin</A>:
    </P>
    <CodeBlock title="page.tsx" language="tsx">
      {`<Image src="https://example.com/towers.jpg" alt="Sandstone towers" width={3} height={2} />`}
    </CodeBlock>
    <P>
      When the URL is only known at runtime, a server can look the size up. Leave out{" "}
      <Code>width</Code> and <Code>height</Code> in Astro, or in a Next.js server component:
    </P>
    <CodeBlock title="page.tsx" language="tsx">
      {`import Image from "@micro-image/next/server";

<Image src={user.photoUrl} alt="Ada" />`}
    </CodeBlock>
    <P>
      The server asks <A href="/proxy">the proxy</A> for the photo's size before it sends the page.
      In Next.js, also set <Code>cacheProxyUrl</Code> in the options of the build plugin. The proxy
      can size JPEG, PNG, WebP and GIF photos. Any other photo gets a box in 4:3 proportions. With
      ipx or imgproxy, set <Code>width</Code> and <Code>height</Code>.
    </P>

    <H2 id="size">{sections.size}</H2>
    <P>
      An image is as wide as the element around it. To make the image smaller, set a width on that
      element. micro-image downloads a file that fits:
    </P>
    <CodeBlock title="page.tsx" language="tsx">
      {`<div style={{ maxWidth: 400 }}>
  <Image src="./towers.jpg" alt="Sandstone towers" />
</div>`}
    </CodeBlock>

    <H2 id="class">{sections.class}</H2>
    <P>
      The class goes on the outer element of the image, a <Code>div</Code> around the{" "}
      <Code>img</Code>:
    </P>
    <CodeBlock title="page.tsx" language="tsx">
      {`<Image src="./towers.jpg" alt="Sandstone towers" className="photo" />`}
    </CodeBlock>
    <P>
      To round the corners, give <Code>.photo</Code> a <Code>border-radius</Code> and{" "}
      <Code>overflow: hidden</Code>. That also rounds the placeholder.
    </P>
    <P>
      A class can't change <Code>position</Code>, <Code>width</Code>, <Code>height</Code> or{" "}
      <Code>padding-bottom</Code> on that element. On the <Code>img</Code>, it can't change{" "}
      <Code>width</Code>, <Code>height</Code> or <Code>object-fit</Code>. micro-image sets them in
      inline styles to keep the photo's space while it loads, and inline styles override a class.
    </P>
    <P>
      Don't set <Code>max-width</Code> in the class. It makes the box narrower but leaves it just as
      tall, so it loses the photo's proportions.{" "}
      <A href="#size">Set the width on the element around it</A>.
    </P>
    <P>
      The class also works with the scoped styles of Astro and Vue. In Svelte, write{" "}
      <Code>:global(.photo)</Code>. To reach the <Code>img</Code>, write{" "}
      <Code>.photo :global(img)</Code> in Astro and <Code>.photo :deep(img)</Code> in Vue.
    </P>

    <H2 id="first">{sections.first}</H2>
    <P>
      Images load lazily by default. The browser waits until it has laid out the page, and skips
      images far below the screen until you scroll closer. For the photo at the top of the page, set{" "}
      <Code>loading="eager"</Code> and <Code>sizes</Code>, so the browser requests it while it reads
      the HTML:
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
      This <Code>sizes</Code> means 960 pixels wide when the window is 1024 pixels or wider, and the
      full width of the window below that. It has to match your CSS.{" "}
      <A href="/how-it-works#html">How It Works</A> compares the load times.
    </P>
    <P>
      Without <Code>sizes</Code>, an eager image loads just as early, but the browser downloads a
      file as wide as the window. That is too large for an image that is narrower than the window.
    </P>

    <H2 id="crop">{sections.crop}</H2>
    <P>
      To give an image different proportions from its photo, set <Code>width</Code> and{" "}
      <Code>height</Code>. This one is square:
    </P>
    <CodeBlock title="page.tsx" language="tsx">
      {`<Image src="./towers.jpg" alt="Sandstone towers" width={1} height={1} objectFit="cover" />`}
    </CodeBlock>
    <P>
      <Code>objectFit</Code> sets how the photo fits. <Code>cover</Code> fills the box and crops the
      photo. <Code>contain</Code> shows the whole photo and can leave empty bands. The default,{" "}
      <Code>none</Code>, makes the photo as wide as the box. It then crops a photo that is too tall,
      and leaves bands around one that is too short.
    </P>

    <H2 id="quality">{sections.quality}</H2>
    <P>
      <Code>generatorOptions</Code> sets the quality, the format and the blur, and all three are
      optional. The default quality is 56 for AVIF and 75 for WebP and JPEG. By default, the proxy
      sends AVIF or WebP to browsers that support them.
    </P>
    <CodeBlock title="page.tsx" language="tsx">
      {`<Image
  src="./towers.jpg"
  alt="Sandstone towers"
  generatorOptions={{ quality: 30, blur: 10 }}
/>`}
    </CodeBlock>
    <P>
      To set them for every image, use <Code>defaultGeneratorOptions</Code>. An image's own options
      override them:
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
          "A path such as `./towers.jpg`, or a full URL. A path needs the build plugin. Required.",
        ],
        [
          "`width`",
          "number",
          "With `height`, the proportions of the box. Required when `src` is a URL. It doesn't set the size on the page.",
        ],
        ["`height`", "number", "See `width`."],
        [
          "`alt`",
          "string",
          "A description of the photo for people who can't see it. It is empty by default, which marks the photo as decorative.",
        ],
        [
          "`objectFit`",
          "`none`, `cover` or `contain`",
          "How the photo fits a box with other proportions. The default is `none`.",
        ],
        [
          "`className` or `class`",
          "string",
          "A class for the outer element. Inline styles there keep the photo's space, and override it.",
        ],
        [
          "`loading`",
          "`lazy` or `eager`",
          "Use `eager` for a photo that is visible when the page opens. The default is `lazy`.",
        ],
        [
          "`sizes`",
          "string",
          "How wide the image is on the page. Set it on eager images, and leave it out on lazy ones.",
        ],
        [
          "`generatorOptions`",
          "object",
          "`quality` from 1 to 100, `format`, and `blur` from 1 to 50.",
        ],
      ]}
    />
    <P>
      <Code>ImageCacheProvider</Code> accepts <Code>cacheProxyUrl</Code>,{" "}
      <Code>defaultGeneratorOptions</Code> and <Code>provider</Code>. You only need{" "}
      <Code>provider</Code> for <A href="/providers">ipx or imgproxy</A>. In Astro, all three are
      options of <Code>microImage()</Code> in <Code>astro.config.mjs</Code>.
    </P>
  </>
);

Usage.getLayout = docsLayout({
  title: "Image Component Props and Examples",
  description:
    "Every prop of micro-image's image component, with a live example to change them on.",
  sections,
  wide: true,
});

export default Usage;
