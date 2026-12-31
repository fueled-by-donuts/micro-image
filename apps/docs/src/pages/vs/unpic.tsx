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
  { name: "@unpic/react on ipx", recording: "unpic-ipx" },
];
const own = wordsOf("micro-image");
const unpic = wordsOf("unpic-ipx");

const sections = {
  live: "Load Both Pages Yourself",
  difference: "micro-image Comes With Its Own Server",
  size: "The Photos Are About the Same Size",
  code: "What You Write",
  choose: "When to Use unpic",
  method: "How This Was Measured",
} satisfies Sections;

const Unpic: PageWithLayout = () => (
  <>
    <PageHeader title="micro-image vs unpic">
      <p>
        micro-image and unpic load a photo equally fast. On a laptop, micro-image takes {own.ms()}{" "}
        and unpic {unpic.ms()}, and on a phone {own.ms("Phone")} and {unpic.ms("Phone")}.
      </p>
      <p>
        micro-image is a component and the server that makes the photos. unpic is a component for an
        image service you already have, such as Cloudinary, imgix or Shopify. If you have one, use
        unpic. If you want to host your own, use micro-image.
      </p>
    </PageHeader>
    <VersusFigure tools={tools} />
    <EveryNumber tools={tools} />

    <H2 id="live">{sections.live}</H2>
    <P>
      Both pages are the same React app, built with Vite. The button loads them in your own browser.
    </P>
    <VersusLiveFigure tools={tools} />

    <H2 id="difference">{sections.difference}</H2>
    <P>
      micro-image&apos;s component asks <A href="/proxy">its own proxy</A> for photos, and the proxy
      resizes them and picks the format. unpic only writes the URLs, so for this test we ran it with
      ipx, an open-source image server that it supports. With another service, unpic&apos;s photos
      are the size that service makes them.
    </P>
    <P>
      micro-image also works <A href="/providers">with ipx and imgproxy</A>, but with no hosted
      service. unpic recognizes the URLs of most image services and needs no setup for them.
    </P>

    <H2 id="size">{sections.size}</H2>
    <P>
      On the laptop, micro-image&apos;s large photo is {own.kb()} and unpic&apos;s, made by ipx, is{" "}
      {unpic.kb()}. {aboutScores} micro-image&apos;s file scores {own.score()} and ipx&apos;s{" "}
      {unpic.score()}, so ipx makes the slightly better file here.
    </P>
    <P>
      On the phone, micro-image downloads less for all four photos, {own.all("Phone")} against{" "}
      {unpic.all("Phone")}. micro-image has a file every 100px, so the small photos get one close to
      their box.
    </P>
    <P>
      The whole page downloads {own.js} of JavaScript with micro-image and {unpic.js} with unpic.
      unpic&apos;s code includes the URL rules of every service it supports.
    </P>

    <H2 id="code">{sections.code}</H2>
    <div className="my-6 flex flex-col gap-4">
      <CodeBlock title="With micro-image" language="tsx">
        {`<Image src="https://example.com/towers.jpg" alt="Sandstone towers" width={4} height={3} />`}
      </CodeBlock>
      <CodeBlock title="With unpic" language="tsx">
        {`<Image
  src="https://cdn.shopify.com/towers.jpg"
  alt="Sandstone towers"
  layout="constrained"
  width={246}
  height={185}
/>`}
      </CodeBlock>
    </div>
    <P>
      <Code>width</Code> and <Code>height</Code> are only the photo&apos;s proportions in
      micro-image, and the image is as wide as the element around it. In unpic they are its largest
      size on the page, and unpic works out <Code>sizes</Code> from them. That is the full window
      width on any screen narrower than the photo. For a photo in a grid, write <Code>sizes</Code>{" "}
      yourself, as we did here.
    </P>

    <H2 id="choose">{sections.choose}</H2>
    <List>
      <li>Your photos are already on an image service or in a CMS that can resize them.</li>
      <li>
        You use Vue, Svelte, Solid, Preact, Qwik, Angular or Lit. unpic has a component for each.
        micro-image has one for React, Next.js and Astro, and{" "}
        <A href="/roadmap#next">the next ones</A> aren&apos;t on npm yet.
      </li>
      <li>You don&apos;t want to run an image server.</li>
    </List>

    <Method id="method" title={sections.method}>
      <li>
        micro-image: a build from just before 0.0.10, which loads the large photo the same way, with
        the proxy&apos;s defaults, AVIF at quality 50. The large photo is{" "}
        <Code>loading=&quot;eager&quot;</Code>.
      </li>
      <li>
        unpic: <Code>@unpic/react</Code> 1.0.2 with its <Code>constrained</Code> layout, and{" "}
        <Code>priority</Code> on the large photo. The photos come from ipx 4.1.0 with its defaults,
        also AVIF at quality 50.
      </li>
    </Method>
  </>
);

Unpic.getLayout = docsLayout({
  title: "unpic Alternative, Benchmarked",
  description:
    "micro-image vs unpic: load time, photo size and JavaScript of @unpic/react and micro-image in three browsers, with both pages running live, and which one fits your site.",
  sections,
  wide: true,
});

export default Unpic;
