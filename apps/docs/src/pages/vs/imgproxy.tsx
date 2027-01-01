import type { PageWithLayout } from "../_app";
import CodeBlock from "../../components/code-block.component";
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
  { name: "imgproxy", recording: "imgproxy" },
];
const own = wordsOf("micro-image-proxy");
const rival = wordsOf("imgproxy");

const sections = {
  live: "Load Both Pages Yourself",
  size: "micro-image Sends Smaller Files by Default",
  cpu: "micro-image Uses Less CPU for a Whole srcset",
  cache: "micro-image Caches Its Results",
  together: "Use Both Together",
  choose: "When to Use imgproxy",
  method: "How This Was Measured",
} satisfies Sections;

const Imgproxy: PageWithLayout = () => (
  <>
    <PageHeader title="micro-image vs imgproxy">
      <p>
        On a laptop, a photo from micro-image&apos;s proxy loads in {own.ms()}, and one from
        imgproxy in {rival.ms()}. On a phone it takes {own.ms("Phone")} and {rival.ms("Phone")}.
        Both have their default quality here, and imgproxy&apos;s is higher, so its files are larger
        and look closer to the original.
      </p>
      <p>
        micro-image&apos;s proxy resizes images for the web and caches them. imgproxy can also crop,
        add watermarks and sign URLs. The free version has no cache.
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
      On the laptop, micro-image&apos;s large photo is {own.kb()} and imgproxy&apos;s {rival.kb()}.
      Both are {own.width()} wide and AVIF, at quality 56 and 63. {aboutScores} micro-image&apos;s
      file scores {own.score()} and imgproxy&apos;s {rival.score()}. You can change the quality in
      both. At the same quality, the AVIF and WebP files are about the same size, and
      micro-image&apos;s JPEG files are smaller, as the next tables show.
    </P>
    <P>
      micro-image sends AVIF or WebP to every browser that supports it. imgproxy keeps the
      original&apos;s format until you set <Code>IMGPROXY_AUTO_AVIF</Code> and{" "}
      <Code>IMGPROXY_AUTO_WEBP</Code>, as we did.
    </P>

    <H2 id="cpu">{sections.cpu}</H2>
    <P>
      A page needs one photo in many widths. For 19 widths of a 5272px photo in AVIF, imgproxy uses{" "}
      {times("imgproxy", "srcset avif")} micro-image&apos;s CPU. micro-image keeps the decoded photo
      and makes the other widths from it, and imgproxy reads the original again for each one.
    </P>
    <ServerCosts rival="imgproxy" />
    <P>
      micro-image uses slightly more CPU than imgproxy to make a small JPEG from an ordinary photo,
      and its file is smaller. At its peak in this test, micro-image&apos;s proxy used{" "}
      {proxies.peakMb["micro-image"]} MB of memory and imgproxy {proxies.peakMb.imgproxy} MB. Memory
      depends on the photos: in <A href="/comparison#cpu">an earlier test</A> with more kinds of
      image, and older versions of both, imgproxy used less.
    </P>

    <H2 id="cache">{sections.cache}</H2>
    <P>
      micro-image keeps the files it made in memory, and on disk when you set <Code>CACHE_DIR</Code>
      . The second visitor gets the file at once. The open-source imgproxy makes the file again for
      every request, so it needs a CDN or another cache in front of it. A cache is part of imgproxy
      Pro, the paid version.
    </P>

    <H2 id="together">{sections.together}</H2>
    <P>
      If you already run imgproxy, you can use micro-image&apos;s component with it, and leave out
      our proxy. The component writes imgproxy&apos;s URLs:
    </P>
    <CodeBlock title="app.tsx" language="tsx">
      {`import { ImageCacheProvider } from "@micro-image/image";
import { imgproxy } from "@micro-image/image/providers";

<ImageCacheProvider provider={imgproxy} cacheProxyUrl="https://imgproxy.example.com">`}
    </CodeBlock>
    <P>
      <A href="/providers#imgproxy">ipx and imgproxy</A> has the settings imgproxy needs for that.
      The URLs aren&apos;t signed, because the key would be public.
    </P>

    <H2 id="choose">{sections.choose}</H2>
    <List>
      <li>
        You need more than resizing, such as smart crops, watermarks or JPEG XL. micro-image only
        changes the width, quality, format and blur.
      </li>
      <li>You need signed URLs. micro-image limits which sites it takes photos from instead.</li>
      <li>You already have a CDN in front of it, so you don&apos;t miss the cache.</li>
      <li>You run on arm64. micro-image&apos;s container is built for amd64 only.</li>
    </List>

    <Method id="method" title={sections.method}>
      <li>micro-image: the proxy&apos;s container with its defaults, AVIF at quality 56.</li>
      <li>
        imgproxy: 4.0.28 with its defaults, plus <Code>IMGPROXY_AUTO_AVIF</Code> and{" "}
        <Code>IMGPROXY_AUTO_WEBP</Code>. Its default AVIF quality is 63.
      </li>
      <ServerMethod />
    </Method>
  </>
);

Imgproxy.getLayout = docsLayout({
  title: "imgproxy Alternative, Benchmarked",
  description:
    "micro-image vs imgproxy: load time, file size, CPU and memory of two self-hosted image servers, with photos from both loading live, and when imgproxy is the better choice.",
  sections,
  wide: true,
});

export default Imgproxy;
