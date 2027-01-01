import type { PageWithLayout } from "../_app";
import CodeBlock from "../../components/code-block.component";
import { A, Code, H2, List, P, PageHeader } from "../../components/prose.component";
import VersusFigure from "../../figures/versus-figure";
import VersusLiveFigure from "../../figures/versus-live-figure";
import docsLayout, { type Sections } from "../../layouts/docs";
import { aboutScores, atQuality50, EveryNumber, Method } from "../../versus/parts";
import { wordsOf, type Tool } from "../../versus/results";

const tools: readonly Tool[] = [
  { name: "micro-image", recording: "micro-image-astro" },
  { name: "Astro <Picture>", recording: "astro-picture" },
  { name: "Astro <Image>", recording: "astro-image" },
];
const own = wordsOf("micro-image-astro");
const picture = wordsOf("astro-picture");
const image = wordsOf("astro-image");

const sections = {
  live: "Load the Pages Yourself",
  size: "micro-image Uses AVIF Without a Setting",
  build: "micro-image Makes Photos on Request, Not in the Build",
  code: "What You Write",
  choose: "When to Use astro:assets",
  method: "How This Was Measured",
} satisfies Sections;

const AstroAssets: PageWithLayout = () => (
  <>
    <PageHeader title="micro-image vs astro:assets">
      <p>
        Astro&apos;s <Code>{`<Picture>`}</Code> set to AVIF loads a photo sooner than micro-image,
        because its default quality is lower and its file smaller. Astro&apos;s{" "}
        <Code>{`<Image>`}</Code>, which makes WebP, is slower than both. On a laptop, micro-image
        takes {own.ms()}, <Code>{`<Picture>`}</Code> {picture.ms()} and <Code>{`<Image>`}</Code>{" "}
        {image.ms()}.
      </p>
      <p>
        micro-image is for a site with many photos, or with photos from another site, because it
        makes them when they are first asked for. Astro makes them during the build of a static
        site, and then needs no image server. No tool here adds JavaScript to the page.
      </p>
    </PageHeader>
    <VersusFigure tools={tools} />
    <EveryNumber tools={tools} />

    <H2 id="live">{sections.live}</H2>
    <P>
      These are real Astro 7 pages, one built with each component. The button loads them in your own
      browser.
    </P>
    <VersusLiveFigure tools={tools} />

    <H2 id="size">{sections.size}</H2>
    <P>
      micro-image sends AVIF or WebP, whichever the browser supports. On the laptop, its large photo
      is {own.kb()}. <Code>{`<Picture>`}</Code> with <Code>avif</Code> in <Code>formats</Code> sends{" "}
      {picture.kb()}, and <Code>{`<Image>`}</Code> sends {image.kb()} of WebP.
    </P>
    <P>
      {aboutScores} micro-image&apos;s file scores {own.score()} and the <Code>{`<Picture>`}</Code>{" "}
      file {picture.score()}. Both are AVIF, at quality 56 and 50, and {own.width()} and{" "}
      {picture.width()} wide. {atQuality50} On the phone, the four photos together are{" "}
      {own.all("Phone")} with micro-image and {picture.all("Phone")} with <Code>{`<Picture>`}</Code>
      .
    </P>

    <H2 id="build">{sections.build}</H2>
    <P>
      In a static site, Astro makes every width of every photo while it builds, so the build takes
      longer with each photo you add. micro-image only reads each photo&apos;s size in the build.{" "}
      <A href="/proxy">The proxy</A> makes a file when a browser first asks for it, and keeps it for
      the next one. The first visitor waits for that.
    </P>

    <H2 id="code">{sections.code}</H2>
    <div className="my-6 flex flex-col gap-4">
      <CodeBlock title="With micro-image" language="tsx">
        {`import { Image } from "@micro-image/astro/components";

<Image src="./towers.jpg" alt="Sandstone towers" />`}
      </CodeBlock>
      <CodeBlock title="With astro:assets" language="tsx">
        {`import { Picture } from "astro:assets";
import towers from "./towers.jpg";

<Picture
  src={towers}
  alt="Sandstone towers"
  formats={["avif", "webp"]}
  layout="constrained"
  width={246}
  height={185}
  sizes="(min-width: 800px) 246px, 33vw"
/>`}
      </CodeBlock>
    </div>
    <P>
      With micro-image, a lazy photo needs no width and no <Code>sizes</Code>. The browser measures
      the box the photo is in. With astro:assets, you write the photo&apos;s largest width, and{" "}
      <Code>sizes</Code> when the photo is narrower than the window on a small screen.
    </P>

    <H2 id="choose">{sections.choose}</H2>
    <List>
      <li>Your site is static and you want no server at all.</li>
      <li>You have few photos, so the build stays short.</li>
      <li>
        You need an API that won&apos;t change. micro-image is on version 0.0.x, and a release can
        still break your code.
      </li>
    </List>
    <P>
      If you stay with astro:assets, use <Code>{`<Picture>`}</Code> with{" "}
      <Code>{`formats={["avif", "webp"]}`}</Code> for large photos. Here it takes the laptop&apos;s
      photo from {image.kb()} to {picture.kb()}. To switch,{" "}
      <A href="/install#astro">add micro-image to Astro</A>.
    </P>

    <Method id="method" title={sections.method}>
      <li>
        micro-image: 0.0.12 with the proxy&apos;s defaults, AVIF at quality 56. The large photo is{" "}
        <Code>loading=&quot;eager&quot;</Code>.
      </li>
      <li>
        astro:assets: Astro 7.5.5 with its <Code>constrained</Code> layout, its default quality, and{" "}
        <Code>priority</Code> on the large photo. <Code>{`<Image>`}</Code> has its default format,
        and <Code>{`<Picture>`}</Code> has AVIF and WebP.
      </li>
    </Method>
  </>
);

AstroAssets.getLayout = docsLayout({
  title: "Astro Image Alternative, Benchmarked",
  description:
    "micro-image vs astro:assets: load time and photo size of Astro's Image and Picture components and micro-image in three browsers, with every page running live.",
  sections,
  wide: true,
});

export default AstroAssets;
