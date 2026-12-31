import type { PageWithLayout } from "../_app";
import CodeBlock from "../../components/code-block.component";
import { A, Code, H2, List, P, PageHeader } from "../../components/prose.component";
import VersusFigure from "../../figures/versus-figure";
import VersusLiveFigure from "../../figures/versus-live-figure";
import docsLayout, { type Sections } from "../../layouts/docs";
import { aboutScores, EveryNumber, Method } from "../../versus/parts";
import { wordsOf, type Tool } from "../../versus/results";

const tools: readonly Tool[] = [
  { name: "micro-image", recording: "micro-image-next" },
  { name: "next/image", recording: "next-image" },
  { name: "next/image, AVIF", recording: "next-image-avif" },
];
const own = wordsOf("micro-image-next");
const webp = wordsOf("next-image");
const avif = wordsOf("next-image-avif");

const sections = {
  live: "Load Both Pages Yourself",
  size: "micro-image Picks a Closer Width",
  code: "What You Write",
  choose: "When to Use next/image",
  switch: "Switch From next/image",
  method: "How This Was Measured",
} satisfies Sections;

const NextImage: PageWithLayout = () => (
  <>
    <PageHeader title="micro-image vs next/image">
      <p>
        On a laptop, micro-image loads the large photo of a page in {own.ms()}, against {webp.ms()}{" "}
        for next/image with its default settings and {avif.ms()} with AVIF turned on. On a phone,
        micro-image takes {own.ms("Phone")}, against {webp.ms("Phone")} and {avif.ms("Phone")}. So
        with AVIF on, next/image is slightly faster on the phone, and it is in Firefox and WebKit
        too.
      </p>
      <p>
        micro-image needs a second server, the proxy that makes the photos. next/image runs inside
        your Next.js server.
      </p>
    </PageHeader>
    <VersusFigure tools={tools} />
    <EveryNumber tools={tools} />

    <H2 id="live">{sections.live}</H2>
    <P>
      These are real Next.js 16 pages, one built with each component. The button loads them in your
      own browser.
    </P>
    <VersusLiveFigure tools={tools} />

    <H2 id="size">{sections.size}</H2>
    <P>
      The photo is 768px wide on the laptop&apos;s screen, which needs a 1536px file. micro-image
      has a file every 100px, so the browser takes the {own.width()} one, at {own.kb()}. next/image
      has 1200px and then {avif.width()}, so its file is {avif.kb()} as AVIF and {webp.kb()} as
      WebP. You can change that list with <Code>deviceSizes</Code> in your Next.js config.
    </P>
    <P>
      micro-image&apos;s file also looks closer to the original here. {aboutScores} micro-image
      scores {own.score()}, next/image {avif.score()} as AVIF and {webp.score()} as WebP. On the
      phone, micro-image&apos;s photo is larger than next/image&apos;s AVIF, {own.kb("Phone")}{" "}
      against {avif.kb("Phone")}, and scores {own.score("Phone")} against {avif.score("Phone")}.
    </P>
    <P>
      The whole page downloads {own.js} of JavaScript with micro-image and {avif.js} with
      next/image. Most of both is React and Next.js.
    </P>

    <H2 id="code">{sections.code}</H2>
    <div className="my-6 flex flex-col gap-4">
      <CodeBlock title="With micro-image" language="tsx">
        {`import Image from "@micro-image/next";

<Image src="./towers.jpg" alt="Sandstone towers" />`}
      </CodeBlock>
      <CodeBlock title="With next/image" language="tsx">
        {`import Image from "next/image";
import towers from "./towers.jpg";

<Image src={towers} alt="Sandstone towers" sizes="(min-width: 800px) 246px, 33vw" />`}
      </CodeBlock>
    </div>
    <P>
      A lazy photo needs no <Code>sizes</Code> with micro-image, because the browser measures the
      box it is in. With next/image you write <Code>sizes</Code> yourself, and change it when the
      layout changes. Without it, the browser picks a file as wide as the window. For the photo at
      the top of the page, <A href="/usage#first">you write sizes</A> with both.
    </P>

    <H2 id="choose">{sections.choose}</H2>
    <List>
      <li>You don&apos;t want to run another server, or your host already optimizes images.</li>
      <li>
        You want a blurred preview while any photo loads, with{" "}
        <Code>placeholder=&quot;blur&quot;</Code>. micro-image only shows one behind an eager photo
        that has no <Code>sizes</Code>.
      </li>
      <li>
        You need an API that won&apos;t change. micro-image is on version 0.0.x, and a release can
        still break your code.
      </li>
    </List>
    <P>
      If you stay with next/image, turn AVIF on. It takes the laptop&apos;s photo from {webp.kb()}{" "}
      to {avif.kb()}:
    </P>
    <CodeBlock title="next.config.ts" language="tsx">
      {`export default { images: { formats: ["image/avif", "image/webp"] } };`}
    </CodeBlock>

    <H2 id="switch">{sections.switch}</H2>
    <P>
      <A href="/install#proxy">Run the proxy</A> and{" "}
      <A href="/install#next">add the build plugin</A>. Then change your images one at a time, since
      both components can be on the same page:
    </P>
    <List>
      <li>
        Import <Code>Image</Code> from <Code>@micro-image/next</Code>, and write the photo&apos;s
        path in <Code>src</Code> instead of importing it.
      </li>
      <li>
        Replace <Code>fill</Code> with an element of the size you want. The image fills it.
      </li>
      <li>
        Replace <Code>preload</Code> or <Code>fetchPriority</Code> with{" "}
        <Code>loading=&quot;eager&quot;</Code>.
      </li>
      <li>
        Move <Code>quality</Code> into <Code>generatorOptions</Code>.
      </li>
    </List>

    <Method id="method" title={sections.method}>
      <li>
        micro-image: a build from just before 0.0.10, which loads the large photo the same way, with
        the proxy&apos;s defaults at the time, AVIF at quality 50. The large photo is{" "}
        <Code>loading=&quot;eager&quot;</Code>.
      </li>
      <li>
        next/image: Next.js 16.5.3 with its default <Code>images</Code> config, and a second time
        with AVIF added to <Code>formats</Code>. The large photo has{" "}
        <Code>loading=&quot;eager&quot;</Code> and <Code>fetchPriority=&quot;high&quot;</Code>, as
        the Next.js docs recommend.
      </li>
      <li>
        <A href="/comparison">The Comparison page</A> has an older test over HTTP/1.1, where
        next/image had <Code>preload</Code> instead. Its times are longer for both.
      </li>
    </Method>
  </>
);

NextImage.getLayout = docsLayout({
  title: "next/image Alternative, Benchmarked",
  description:
    "micro-image vs next/image: load time, photo size, quality and JavaScript in three browsers, with both pages running live, and when next/image is the better choice.",
  sections,
  wide: true,
});

export default NextImage;
