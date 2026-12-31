import type { PageWithLayout } from "../_app";
import CodeBlock from "../../components/code-block.component";
import { A, Code, H2, List, P, PageHeader } from "../../components/prose.component";
import VersusFigure from "../../figures/versus-figure";
import VersusLiveFigure from "../../figures/versus-live-figure";
import docsLayout, { type Sections } from "../../layouts/docs";
import { aboutScores, EveryNumber, Method } from "../../versus/parts";
import { wordsOf, type Tool } from "../../versus/results";

const tools: readonly Tool[] = [
  { name: "micro-image", recording: "micro-image" },
  { name: "vite-imagetools", recording: "vite-imagetools" },
];
const own = wordsOf("micro-image");
const imagetools = wordsOf("vite-imagetools");

const sections = {
  live: "Load Both Pages Yourself",
  size: "The Photos Are About the Same Size",
  build: "micro-image Makes Photos on Request, Not in the Build",
  code: "What You Write",
  choose: "When to Use vite-imagetools",
  method: "How This Was Measured",
} satisfies Sections;

const ViteImagetools: PageWithLayout = () => (
  <>
    <PageHeader title="micro-image vs vite-imagetools">
      <p>
        micro-image and vite-imagetools load a photo equally fast on a laptop, in {own.ms()} and{" "}
        {imagetools.ms()}. On a phone, micro-image takes {own.ms("Phone")} and vite-imagetools{" "}
        {imagetools.ms("Phone")}, because micro-image has more widths to pick from.
      </p>
      <p>
        micro-image makes photos on a server when a browser asks for them. vite-imagetools makes
        them while Vite builds your site, so it needs no server, and it only works for photos in
        your project.
      </p>
    </PageHeader>
    <VersusFigure tools={tools} />
    <EveryNumber tools={tools} />

    <H2 id="live">{sections.live}</H2>
    <P>
      Both pages are the same React app, built with Vite. The button loads them in your own browser.
    </P>
    <VersusLiveFigure tools={tools} />

    <H2 id="size">{sections.size}</H2>
    <P>
      On the laptop, micro-image&apos;s large photo is {own.kb()} and vite-imagetools&apos;s is{" "}
      {imagetools.kb()}. Both are {own.width()} wide and AVIF at quality 50. {aboutScores}{" "}
      micro-image&apos;s file scores {own.score()} and vite-imagetools&apos;s {imagetools.score()}.
    </P>
    <P>
      On the phone, micro-image downloads {own.all("Phone")} for all four photos and vite-imagetools{" "}
      {imagetools.all("Phone")}. We gave vite-imagetools five widths for the large photo and three
      for each small one. micro-image has a file every 100px. More widths would close the gap, and
      each one makes the build longer.
    </P>

    <H2 id="build">{sections.build}</H2>
    <P>
      vite-imagetools makes each photo in every width and format you list before you can deploy.
      micro-image&apos;s <A href="/proxy">proxy</A> only makes the files that browsers ask for, and
      keeps them for the next visitor. The first visitor waits for the photo to be made. The proxy
      also takes photos from other sites, such as a CMS or a storage bucket.
    </P>

    <H2 id="code">{sections.code}</H2>
    <div className="my-6 flex flex-col gap-4">
      <CodeBlock title="With micro-image" language="tsx">
        {`import Image from "@micro-image/react";

<Image src="./towers.jpg" alt="Sandstone towers" />`}
      </CodeBlock>
      <CodeBlock title="With vite-imagetools" language="tsx">
        {`import towers from "./towers.jpg?w=250;500;750&format=avif;webp;jpg&as=picture";

<picture>
  {Object.entries(towers.sources).map(([type, srcSet]) => (
    <source key={type} type={\`image/\${type}\`} srcSet={srcSet} sizes="33vw" />
  ))}
  <img
    src={towers.img.src}
    width={towers.img.w}
    height={towers.img.h}
    alt="Sandstone towers"
    loading="lazy"
  />
</picture>`}
      </CodeBlock>
    </div>
    <P>
      micro-image writes the <Code>srcset</Code> and, for a lazy photo, the <Code>sizes</Code>.
      vite-imagetools gives you the files, and you write the markup. micro-image&apos;s build plugin
      reads the photo&apos;s proportions, in <A href="/install#react-vite">React with Vite</A>,{" "}
      <A href="/install#next">Next.js</A> and <A href="/install#astro">Astro</A>.
    </P>

    <H2 id="choose">{sections.choose}</H2>
    <List>
      <li>All your photos are in your project, and you want no server for them.</li>
      <li>You want full control over the markup, the widths and the formats.</li>
      <li>
        You use Vue, Svelte or no framework. vite-imagetools works with everything Vite builds, and{" "}
        micro-image has components for React, Next.js and Astro.
      </li>
    </List>

    <Method id="method" title={sections.method}>
      <li>
        micro-image: a build from just before 0.0.10, which loads the large photo the same way, with
        the proxy&apos;s defaults, AVIF at quality 50. The large photo is{" "}
        <Code>loading=&quot;eager&quot;</Code>.
      </li>
      <li>
        vite-imagetools: 12.0.2 with its default quality, in AVIF, WebP and JPEG. The large photo
        has files of 400, 800, 1200, 1600 and 1900px, and{" "}
        <Code>fetchPriority=&quot;high&quot;</Code>. The small ones have 250, 500 and 750px.
      </li>
    </Method>
  </>
);

ViteImagetools.getLayout = docsLayout({
  title: "vite-imagetools Alternative, Benchmarked",
  description:
    "micro-image vs vite-imagetools: photos made on request or during the build, compared on load time, size and quality in three browsers, with both pages running live.",
  sections,
  wide: true,
});

export default ViteImagetools;
