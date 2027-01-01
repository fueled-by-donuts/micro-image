import type { PageWithLayout } from "../_app";
import CodeBlock from "../../components/code-block.component";
import { A, Code, H2, List, P, PageHeader } from "../../components/prose.component";
import VersusFigure from "../../figures/versus-figure";
import VersusLiveFigure from "../../figures/versus-live-figure";
import docsLayout, { type Sections } from "../../layouts/docs";
import { aboutScores, atQuality50, EveryNumber, Method } from "../../versus/parts";
import { wordsOf, type Tool } from "../../versus/results";

const tools: readonly Tool[] = [
  { name: "micro-image", recording: "micro-image-nuxt" },
  { name: "<NuxtPicture>", recording: "nuxt-picture" },
  { name: "<NuxtImg>", recording: "nuxt-img" },
];
const own = wordsOf("micro-image-nuxt");
const picture = wordsOf("nuxt-picture");
const image = wordsOf("nuxt-img");

const sections = {
  live: "Load the Pages Yourself",
  size: "micro-image Uses AVIF Without a Setting",
  cache: "micro-image Caches Its Results",
  code: "What You Write",
  choose: "When to Use Nuxt Image",
  method: "How This Was Measured",
} satisfies Sections;

const NuxtImage: PageWithLayout = () => (
  <>
    <PageHeader title="micro-image vs Nuxt Image">
      <p>
        micro-image loads a photo as fast as Nuxt Image&apos;s <Code>{`<NuxtPicture>`}</Code> set to
        AVIF on a phone, in {own.ms("Phone")} and {picture.ms("Phone")}. On a laptop,{" "}
        <Code>{`<NuxtPicture>`}</Code> is faster, with {picture.ms()} against {own.ms()}.{" "}
        <Code>{`<NuxtImg>`}</Code> is slower than both, because it keeps a JPEG as a JPEG. It takes{" "}
        {image.ms("Phone")} on the phone and {image.ms()} on the laptop.
      </p>
      <p>
        Nuxt Image makes the photos inside your Nuxt server, so there is nothing else to run.
        micro-image needs its own container, and keeps the files it makes.
      </p>
    </PageHeader>
    <VersusFigure tools={tools} />
    <EveryNumber tools={tools} />

    <H2 id="live">{sections.live}</H2>
    <P>
      These are real Nuxt 4 pages, one built with each component. The button loads them in your own
      browser.
    </P>
    <VersusLiveFigure tools={tools} />

    <H2 id="size">{sections.size}</H2>
    <P>
      micro-image sends AVIF or WebP, whichever the browser supports. On the laptop, its large photo
      is {own.kb()}. <Code>{`<NuxtPicture>`}</Code> with <Code>avif</Code> in <Code>format</Code>{" "}
      sends {picture.kb()}, and <Code>{`<NuxtImg>`}</Code> sends {image.kb()} of JPEG.
    </P>
    <P>
      {aboutScores} micro-image&apos;s file scores {own.score()} and the{" "}
      <Code>{`<NuxtPicture>`}</Code> file {picture.score()}. Both are AVIF, at quality 56 and 50,
      and {own.width()} and {picture.width()} wide. {atQuality50}
    </P>
    <P>
      The phone needs a photo 1029px wide. micro-image has a file every 100px, so it sends one of{" "}
      {own.width("Phone")}. Nuxt Image makes its widths from the screen sizes in your config, and
      the next one up is {picture.width("Phone")}. For all four photos, the phone downloads{" "}
      {own.all("Phone")} with micro-image and {picture.all("Phone")} with{" "}
      <Code>{`<NuxtPicture>`}</Code>.
    </P>

    <H2 id="cache">{sections.cache}</H2>
    <P>
      micro-image keeps the files it made in memory, and on disk when you set <Code>CACHE_DIR</Code>
      , so only the first visitor waits for a photo. Nuxt Image runs <A href="/vs/ipx">ipx</A>{" "}
      inside your server, which makes the file again for every request. Put a CDN in front of it, or
      build the site with <Code>nuxt generate</Code>, which makes all the photos in the build.
    </P>

    <H2 id="code">{sections.code}</H2>
    <div className="my-6 flex flex-col gap-4">
      <CodeBlock title="With micro-image" language="tsx">
        {`<script setup>
import Image from "@micro-image/vue";
</script>

<template>
  <Image src="./towers.jpg" alt="Sandstone towers" />
</template>`}
      </CodeBlock>
      <CodeBlock title="With Nuxt Image" language="tsx">
        {`<template>
  <NuxtPicture
    src="/towers.jpg"
    alt="Sandstone towers"
    format="avif,webp"
    width="246"
    height="184"
    sizes="sm:33vw md:246px"
    loading="lazy"
  />
</template>`}
      </CodeBlock>
    </div>
    <P>
      With micro-image, a lazy photo needs no width and no <Code>sizes</Code>. The build reads the
      photo&apos;s shape, and the browser measures the box the photo is in. With Nuxt Image, you
      write how wide the photo is at each screen size. You also write its width and height, or the
      page moves when the photo arrives.
    </P>

    <H2 id="choose">{sections.choose}</H2>
    <List>
      <li>You want no other server to run, or your site is fully static.</li>
      <li>
        You already pay for an image service. Nuxt Image has providers for Cloudinary, Imgix,
        Cloudflare and dozens more.
      </li>
      <li>
        You need to crop or rotate photos. micro-image only changes the width, quality, format and
        blur.
      </li>
      <li>
        You need an API that won&apos;t change. micro-image is on version 0.0.x, and a release can
        still break your code.
      </li>
    </List>
    <P>
      If you stay with Nuxt Image, use <Code>{`<NuxtPicture>`}</Code> with{" "}
      <Code>format=&quot;avif,webp&quot;</Code> for large photos. Here it takes the laptop&apos;s
      photo from {image.kb()} to {picture.kb()}. To switch,{" "}
      <A href="/install#vue">add micro-image to Nuxt</A>.
    </P>

    <Method id="method" title={sections.method}>
      <li>
        micro-image: a build from just after 0.0.12, with the proxy&apos;s defaults, AVIF at quality
        56. The large photo is <Code>loading=&quot;eager&quot;</Code>. Use a later version than
        0.0.12 with Nuxt: up to that one, the page also downloaded every original photo in the
        background once it had loaded.
      </li>
      <li>
        Nuxt Image: 2.2.1 on Nuxt 4.7.1, with its default quality and widths, and{" "}
        <Code>fetchpriority=&quot;high&quot;</Code> on the large photo. <Code>{`<NuxtImg>`}</Code>{" "}
        has its default format, and <Code>{`<NuxtPicture>`}</Code> has AVIF and WebP.
      </li>
      <li>
        Nuxt Image has its own syntax for <Code>sizes</Code>, so it got the closest match:{" "}
        <Code>sm:100vw md:768px</Code> for the large photo and <Code>sm:33vw md:246px</Code> for the
        small ones.
      </li>
    </Method>
  </>
);

NuxtImage.getLayout = docsLayout({
  title: "Nuxt Image Alternative, Benchmarked",
  description:
    "micro-image vs Nuxt Image: load time and photo size of NuxtImg, NuxtPicture and micro-image in three browsers, with every page running live.",
  sections,
  wide: true,
});

export default NuxtImage;
