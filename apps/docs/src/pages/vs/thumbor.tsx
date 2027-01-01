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
  { name: "thumbor", recording: "thumbor" },
];
const own = wordsOf("micro-image-proxy");
const rival = wordsOf("thumbor");

const sections = {
  live: "Load Both Pages Yourself",
  size: "micro-image Sends Smaller Files",
  cpu: "micro-image Uses Less CPU for a Whole srcset",
  component: "micro-image Comes With a Component",
  choose: "When to Use thumbor",
  method: "How This Was Measured",
} satisfies Sections;

const Thumbor: PageWithLayout = () => (
  <>
    <PageHeader title="micro-image vs thumbor">
      <p>
        On a laptop, a photo from micro-image&apos;s proxy loads in {own.ms()}, and one from thumbor
        in {rival.ms()}. micro-image sends an AVIF file of {own.kb()}, and thumbor a WebP file of{" "}
        {rival.kb()}.
      </p>
      <p>
        micro-image is an image component and a proxy that resizes and caches. thumbor is a server
        only. It can find faces and other subjects in a photo and crop around them, and micro-image
        can&apos;t.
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
      micro-image sends AVIF or WebP to every browser that supports it, at quality 56 and 75.
      thumbor keeps the original&apos;s format until you turn on <Code>AUTO_WEBP</Code> or{" "}
      <Code>AUTO_AVIF</Code>. With both on, it sent WebP. Its quality is 80 for every format, and
      with <Code>AUTO_AVIF</Code> alone its AVIF files were larger than its WebP ones.
    </P>
    <P>
      {aboutScores} On the laptop, micro-image&apos;s file scores {own.score()} and thumbor&apos;s{" "}
      {rival.score()}, so they look about equally close to the original. At the same quality, the
      AVIF and WebP files are about the same size, and micro-image&apos;s JPEG files are smaller, as
      the next tables show.
    </P>

    <H2 id="cpu">{sections.cpu}</H2>
    <P>
      For 19 widths of a 5272px photo in AVIF, thumbor uses {times("thumbor", "srcset avif")}{" "}
      micro-image&apos;s CPU. micro-image keeps the decoded photo and makes the other widths from
      it, and thumbor decodes the original again for each one.
    </P>
    <ServerCosts rival="thumbor" />
    <P>
      At its peak in this test, micro-image&apos;s proxy used {proxies.peakMb["micro-image"]} MB of
      memory and thumbor {proxies.peakMb.thumbor} MB, as one process. thumbor needs one process for
      each core you want it to use.
    </P>

    <H2 id="component">{sections.component}</H2>
    <P>
      micro-image has components for <A href="/install#next">Next.js</A>,{" "}
      <A href="/install#astro">Astro</A> and <A href="/install#react">React</A>, which write the{" "}
      <Code>srcset</Code> and reserve the photo&apos;s space. With thumbor, you write that HTML
      yourself or find a component that knows its URLs. micro-image&apos;s component doesn&apos;t
      work with thumbor.
    </P>
    <P>
      micro-image&apos;s proxy keeps its results in memory by default, and on disk when you set{" "}
      <Code>CACHE_DIR</Code>. thumbor makes the file again for every request until you set{" "}
      <Code>RESULT_STORAGE</Code>.
    </P>

    <H2 id="choose">{sections.choose}</H2>
    <List>
      <li>You crop photos to other shapes, and faces have to stay in the picture.</li>
      <li>
        You need watermarks, color filters or your own filters in Python. micro-image only changes
        the width, quality, format and blur.
      </li>
      <li>You need signed URLs. micro-image limits which sites it takes photos from instead.</li>
    </List>

    <Method id="method" title={sections.method}>
      <li>micro-image: the proxy&apos;s container with its defaults, AVIF at quality 56.</li>
      <li>
        thumbor: 7.8.0 on Python 3.13 with its defaults, plus <Code>AUTO_AVIF</Code>,{" "}
        <Code>AUTO_WEBP</Code> and the package <Code>pillow-avif-plugin</Code> 1.6.0.
      </li>
      <ServerMethod />
    </Method>
  </>
);

Thumbor.getLayout = docsLayout({
  title: "thumbor Alternative, Benchmarked",
  description:
    "micro-image vs thumbor: load time, file size, CPU and memory of two self-hosted image servers, with photos from both loading live, and when thumbor is the better choice.",
  sections,
  wide: true,
});

export default Thumbor;
