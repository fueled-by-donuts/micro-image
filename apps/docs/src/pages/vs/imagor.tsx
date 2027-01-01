import type { PageWithLayout } from "../_app";
import { A, Code, H2, List, P, PageHeader } from "../../components/prose.component";
import VersusFigure from "../../figures/versus-figure";
import VersusLiveFigure from "../../figures/versus-live-figure";
import docsLayout, { type Sections } from "../../layouts/docs";
import {
  aboutScores,
  EveryNumber,
  Method,
  ServerCosts,
  ServerMethod,
  times,
} from "../../versus/parts";
import { proxies, wordsOf, type Tool } from "../../versus/results";

const tools: readonly Tool[] = [
  { name: "micro-image", recording: "micro-image-proxy" },
  { name: "imagor", recording: "imagor" },
];
const own = wordsOf("micro-image-proxy");
const rival = wordsOf("imagor");

const sections = {
  live: "Load Both Pages Yourself",
  size: "imagor Sends Smaller Files by Default",
  cpu: "micro-image Uses Less CPU for a Whole srcset",
  component: "micro-image Comes With a Component",
  choose: "When to Use imagor",
  method: "How This Was Measured",
} satisfies Sections;

const Imagor: PageWithLayout = () => (
  <>
    <PageHeader title="micro-image vs imagor">
      <p>
        On a laptop, a photo from micro-image&apos;s proxy loads in {own.ms()}, and one from imagor
        in {rival.ms()}. imagor&apos;s file is smaller and further from the original. To make a
        photo in 19 widths as AVIF, imagor uses {times("imagor", "srcset avif")} micro-image&apos;s
        CPU.
      </p>
      <p>
        micro-image is an image component and a proxy that resizes and caches. imagor is a server
        only, with many more operations, and it reads thumbor&apos;s URLs.
      </p>
    </PageHeader>
    <VersusFigure tools={tools} />
    <EveryNumber tools={tools} />

    <H2 id="live">{sections.live}</H2>
    <P>
      The two pages are the same plain HTML, with no JavaScript. Only the server that made the
      photos is different. The button loads them in your own browser.
    </P>
    <VersusLiveFigure tools={tools} />

    <H2 id="size">{sections.size}</H2>
    <P>
      On the laptop, micro-image&apos;s large photo is {own.kb()} and imagor&apos;s is {rival.kb()}.
      Both are {own.width()} wide and AVIF, with each server&apos;s default settings. {aboutScores}{" "}
      micro-image&apos;s file scores {own.score()} and imagor&apos;s {rival.score()}. You can change
      the quality in both. At the same quality, the AVIF and WebP files are about the same size, and
      micro-image&apos;s JPEG files are smaller, as the next tables show.
    </P>
    <P>
      micro-image sends AVIF or WebP to every browser that supports it. imagor keeps the
      original&apos;s format until you set <Code>IMAGOR_AUTO_AVIF</Code> and{" "}
      <Code>IMAGOR_AUTO_WEBP</Code>, as we did.
    </P>

    <H2 id="cpu">{sections.cpu}</H2>
    <P>
      micro-image keeps the decoded photo and makes the other widths from it. imagor reads the
      original again for each width, unless you turn on its cache for decoded images, which is off
      by default. For a small WebP or JPEG from an ordinary photo, micro-image uses slightly more
      CPU than imagor.
    </P>
    <ServerCosts rival="imagor" />
    <P>
      At its peak in this test, micro-image&apos;s proxy used {proxies.peakMb["micro-image"]} MB of
      memory and imagor {proxies.peakMb.imagor} MB.
    </P>

    <H2 id="component">{sections.component}</H2>
    <P>
      micro-image has components for <A href="/install#next">Next.js</A>,{" "}
      <A href="/install#astro">Astro</A> and <A href="/install#react">React</A>, which write the{" "}
      <Code>srcset</Code> and reserve the photo&apos;s space. With imagor, you write that HTML
      yourself or find a component that knows its URLs. micro-image&apos;s component doesn&apos;t
      work with imagor.
    </P>
    <P>
      micro-image&apos;s proxy keeps its results in memory by default, and on disk when you set{" "}
      <Code>CACHE_DIR</Code>. imagor can keep them on disk, on S3 or on Google Cloud Storage, once
      you set up its result storage.
    </P>

    <H2 id="choose">{sections.choose}</H2>
    <List>
      <li>You move away from thumbor and want to keep your URLs.</li>
      <li>
        You need crops, watermarks, text or color filters. micro-image only changes the width,
        quality, format and blur.
      </li>
      <li>Your photos are in a private S3 or Google Cloud Storage bucket.</li>
      <li>You need signed URLs. micro-image limits which sites it takes photos from instead.</li>
    </List>

    <Method id="method" title={sections.method}>
      <li>micro-image: the proxy&apos;s container with its defaults, AVIF at quality 56.</li>
      <li>
        imagor: 1.11.1 with its defaults, plus <Code>IMAGOR_AUTO_AVIF</Code> and{" "}
        <Code>IMAGOR_AUTO_WEBP</Code>.
      </li>
      <ServerMethod />
    </Method>
  </>
);

Imagor.getLayout = docsLayout({
  title: "imagor Alternative, Benchmarked",
  description:
    "micro-image vs imagor: load time, file size, CPU and memory of two self-hosted image servers, with photos from both loading live, and when imagor is the better choice.",
  sections,
  wide: true,
});

export default Imagor;
