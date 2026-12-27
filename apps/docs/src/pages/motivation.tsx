import type { PageConfig } from "next";
import type { PageWithLayout } from "./_app";
import { A, Code, H2, List, P, PageHeader } from "../components/prose.component";
import docsLayout, { type Sections } from "../layouts/docs";

// static markup and plain links: nothing to hydrate, so ship no JavaScript
export const config: PageConfig = { unstable_runtimeJS: false };

const sections = {
  layout: "Your CSS Already Says How Wide It Is",
  server: "A Server You Can Run Anywhere",
  framework: "One Component, Not One Framework",
  who: "Who It Is For",
  order: "What Comes First",
} satisfies Sections;

const Motivation: PageWithLayout = () => (
  <>
    <PageHeader title="Motivation">
      <p>
        To serve an image at the right size, you need a <Code>srcset</Code>, a <Code>sizes</Code>{" "}
        that matches your CSS, and a server that resizes. micro-image gives you all three from one{" "}
        <Code>{"<Image>"}</Code>.
      </p>
    </PageHeader>

    <H2 id="layout">{sections.layout}</H2>
    <P>
      To pick a file, a browser needs the width of the image. HTML has a place to write it, the{" "}
      <Code>sizes</Code> attribute, and the CSS has the same answer in another form. Two copies of
      one fact drift apart, and a wrong <Code>sizes</Code> looks fine on screen while it downloads
      several times too much.
    </P>
    <P>
      micro-image reads the width from the page. Browsers can now do that themselves for lazy
      images, with <Code>sizes="auto"</Code>. micro-image uses it, writes the list of files that
      goes with it, and measures the box itself where <Code>auto</Code> doesn't work.
    </P>

    <H2 id="server">{sections.server}</H2>
    <P>
      The files have to come from somewhere. micro-image's proxy is one container that works for any
      site, on any host. You decide which images it serves and how long it keeps them. If you
      already run <A href="/providers">ipx or imgproxy</A>, use that.
    </P>

    <H2 id="framework">{sections.framework}</H2>
    <P>
      The proxy answers plain URLs, so it doesn't care what wrote them. There are packages for{" "}
      <A href="/install">Next.js, Astro and React</A>. They share one core, and each{" "}
      <A href="/build-plugin">build plugin</A> only finds the images in its framework's files.
    </P>

    <H2 id="who">{sections.who}</H2>
    <P>
      First, its maintainer's own sites: a feature none of them needs has to wait. Then developers
      who want to host their images themselves. A <A href="/roadmap#later">hosted proxy</A> may come
      later, for those who don't.
    </P>

    <H2 id="order">{sections.order}</H2>
    <P>When two goals conflict, micro-image goes by this order:</P>
    <List>
      <li>
        <strong className="font-semibold">Trust.</strong> The code does what these pages say, and a
        prop or a URL doesn't change without a note in the changelog.
      </li>
      <li>
        <strong className="font-semibold">Speed.</strong> How soon the photo is on the screen, from
        the HTML to the proxy. <A href="/comparison">The comparison</A> has the measurements,
        including the ones micro-image loses.
      </li>
      <li>
        <strong className="font-semibold">Ease.</strong> One import and a <Code>src</Code>.
      </li>
    </List>
  </>
);

Motivation.getLayout = docsLayout({
  title: "Motivation",
  description: "Why micro-image exists, who it is for, and what it puts first.",
  sections,
});

export default Motivation;
