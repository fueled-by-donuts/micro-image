import type { PageWithLayout } from "../_app";
import CodeBlock from "../../components/code-block.component";
import { A, Code, H2, List, P, PageHeader } from "../../components/prose.component";
import VersusFigure from "../../figures/versus-figure";
import VersusLiveFigure from "../../figures/versus-live-figure";
import docsLayout, { type Sections } from "../../layouts/docs";
import {
  aboutScores,
  atQuality50,
  EveryNumber,
  Method,
  ServerCosts,
  ServerMethod,
  times,
} from "../../versus/parts";
import { proxies, wordsOf, type Tool } from "../../versus/results";

const tools: readonly Tool[] = [
  { name: "micro-image", recording: "micro-image-proxy" },
  { name: "ipx", recording: "ipx" },
];
const own = wordsOf("micro-image-proxy");
const rival = wordsOf("ipx");

const sections = {
  live: "Load Both Pages Yourself",
  size: "ipx Sends Smaller Files by Default",
  cpu: "micro-image Uses Less CPU for a Whole srcset",
  cache: "micro-image Caches Its Results",
  together: "Use Both Together",
  choose: "When to Use ipx",
  method: "How This Was Measured",
} satisfies Sections;

const Ipx: PageWithLayout = () => (
  <>
    <PageHeader title="micro-image vs ipx">
      <p>
        Once the photos are made, ipx&apos;s load sooner than micro-image&apos;s, because its
        default quality is lower and its files smaller. On a laptop, a photo from micro-image takes{" "}
        {own.ms()} and one from ipx {rival.ms()}. To make that photo in 19 widths as AVIF, ipx uses{" "}
        {times("ipx", "srcset avif")} micro-image&apos;s CPU.
      </p>
      <p>
        micro-image&apos;s proxy is a container that caches its results. ipx is a Node package that
        you can also put inside your own server, as Nuxt Image does.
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
      On the laptop, micro-image&apos;s large photo is {own.kb()} and ipx&apos;s is {rival.kb()}.
      Both are {own.width()} wide and AVIF, at quality 56 and 50. {aboutScores} micro-image&apos;s
      file scores {own.score()} and ipx&apos;s {rival.score()}. {atQuality50}
    </P>

    <H2 id="cpu">{sections.cpu}</H2>
    <P>
      micro-image spends less time on each AVIF, and it reuses the decoded photo to make the other
      widths. ipx reads the original again for each width. For small files from an ordinary photo,
      the two use about the same CPU in WebP and JPEG.
    </P>
    <ServerCosts rival="ipx" />
    <P>
      At its peak in this test, micro-image&apos;s proxy used {proxies.peakMb["micro-image"]} MB of
      memory and ipx {proxies.peakMb.ipx.toLocaleString("en-US")} MB.
    </P>

    <H2 id="cache">{sections.cache}</H2>
    <P>
      micro-image keeps the files it made in memory, and on disk when you set <Code>CACHE_DIR</Code>
      , so only the first visitor waits for a photo. ipx makes the file again for every request. Put
      a CDN or another cache in front of it.
    </P>

    <H2 id="together">{sections.together}</H2>
    <P>
      If you already run ipx, you can use micro-image&apos;s component with it, and leave out our
      proxy. The component writes ipx&apos;s URLs:
    </P>
    <CodeBlock title="app.tsx" language="tsx">
      {`import { ImageCacheProvider } from "@micro-image/image";
import { ipx } from "@micro-image/image/providers";

<ImageCacheProvider provider={ipx} cacheProxyUrl="https://ipx.example.com">`}
    </CodeBlock>
    <P>
      <A href="/providers#ipx">ipx and imgproxy</A> has the settings ipx needs for that.
    </P>

    <H2 id="choose">{sections.choose}</H2>
    <List>
      <li>You use Nuxt. Its image module already has ipx inside.</li>
      <li>You want the image server inside your own Node server, with no container.</li>
      <li>
        You need to crop, rotate, sharpen or tint photos. micro-image only changes the width,
        quality, format and blur.
      </li>
      <li>You run on arm64. micro-image&apos;s container is built for amd64 only.</li>
    </List>

    <Method id="method" title={sections.method}>
      <li>micro-image: the proxy&apos;s container with its defaults, AVIF at quality 56.</li>
      <li>
        ipx: 4.1.0, run with <Code>ipx serve</Code> and its defaults. The URLs ask for{" "}
        <Code>f_auto</Code>, which sends AVIF to a browser that supports it.
      </li>
      <ServerMethod />
    </Method>
  </>
);

Ipx.getLayout = docsLayout({
  title: "ipx Alternative, Benchmarked",
  description:
    "micro-image vs ipx: load time, file size, quality and CPU of two self-hosted image servers, with photos from both loading live, and when ipx is the better choice.",
  sections,
  wide: true,
});

export default Ipx;
