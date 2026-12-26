import type { PageConfig } from "next";
import type { PageWithLayout } from "./_app";
import { A, Code, H2, List, P, PageHeader } from "../components/prose.component";
import docsLayout, { type Sections } from "../layouts/docs";
import { repositoryUrl } from "../layouts/nav";

// static markup and plain links: nothing to hydrate, so ship no JavaScript
export const config: PageConfig = { unstable_runtimeJS: false };

const sections = {
  today: "Works Today",
  next: "Next",
  later: "Later",
  never: "Not Planned",
} satisfies Sections;

const issue = (number: number) => `${repositoryUrl}/issues/${number}`;

const Roadmap: PageWithLayout = () => (
  <>
    <PageHeader title="Roadmap">
      <p>
        micro-image is at version {process.env.MICRO_IMAGE_VERSION}. Until 1.0, a release can change
        a prop or a URL, and{" "}
        <A href={`${repositoryUrl}/blob/main/packages/micro-image-image/CHANGELOG.md`}>
          the changelog
        </A>{" "}
        says so when one does.
      </p>
    </PageHeader>

    <H2 id="today">{sections.today}</H2>
    <List>
      <li>
        Packages for Next.js, Astro and React, <A href="/install">on npm</A>. The first two come
        with <A href="/build-plugin">the build plugin</A>.
      </li>
      <li>The proxy, in one container, with AVIF and WebP and a cache in memory and on disk.</li>
      <li>
        <A href="/providers">ipx and imgproxy</A>, in place of the proxy.
      </li>
    </List>

    <H2 id="next">{sections.next}</H2>
    <List>
      <li>
        A package for React with Vite, with the build plugin in it.{" "}
        <A href={`${repositoryUrl}/tree/main/examples/react`}>It works in the repository</A>.
      </li>
      <li>Packages for Vue and Svelte, one at a time.</li>
      <li>
        <A href={issue(57)}>Animated GIFs as animated WebP</A>, resized like any other image.
      </li>
      <li>
        <A href={issue(56)}>Smaller PNGs</A>. The proxy keeps every pixel of a PNG today, and most
        of them could be much smaller.
      </li>
      <li>
        <A href={issue(58)}>More kinds of originals</A>. An AVIF or TIFF original goes through
        unchanged for now.
      </li>
    </List>

    <H2 id="later">{sections.later}</H2>
    <List>
      <li>Packages for Solid and Preact.</li>
      <li>
        A dynamic image, whose URL you only have at runtime, with no <Code>width</Code> or{" "}
        <Code>height</Code> to pass. The proxy would answer with its shape.
      </li>
      <li>
        A hosted proxy, for people who don't want to run one. It will be the same proxy, and
        everything it can do will also work on yours.
      </li>
    </List>

    <H2 id="never">{sections.never}</H2>
    <List>
      <li>A CDN. Put the one you like in front of the proxy.</li>
      <li>
        The layout modes of next/image, such as <Code>fill</Code>. Your CSS sets the size, and
        micro-image follows it.
      </li>
    </List>
    <P>
      Something missing? <A href={`${repositoryUrl}/issues`}>Open an issue</A>.
    </P>
  </>
);

Roadmap.getLayout = docsLayout({
  title: "Roadmap",
  description: "What works in micro-image today, what comes next, and what it won't do.",
  sections,
});

export default Roadmap;
