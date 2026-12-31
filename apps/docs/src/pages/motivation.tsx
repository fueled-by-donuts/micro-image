import type { PageConfig } from "next";
import type { PageWithLayout } from "./_app";
import { A, Code, H2, List, P, PageHeader } from "../components/prose.component";
import docsLayout, { type Sections } from "../layouts/docs";

// static markup and plain links: nothing to hydrate, so ship no JavaScript
export const config: PageConfig = { unstable_runtimeJS: false };

const sections = {
  layout: "The Width Comes from the Page",
  server: "You Host the Proxy",
  framework: "It Works in Several Frameworks",
  who: "Who It Is For",
  order: "Priorities",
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
      A browser needs an image's width before it can pick a file. You can write that width in{" "}
      <Code>sizes</Code>, but your CSS already sets it, so you have to keep the two in sync. When
      they don't match, the page still looks right, but the download can be several times too large.
    </P>
    <P>
      micro-image gets the width from the page. For lazy images, it sets <Code>sizes="auto"</Code>,
      and the browser uses the image's real width. An eager image starts loading before the browser
      knows its width, so you write <Code>sizes</Code> for that one.
    </P>

    <H2 id="server">{sections.server}</H2>
    <P>
      The proxy is one container that works for any site, on any host. You choose which sites it
      takes images from and how much space it uses. If you already run{" "}
      <A href="/providers">ipx or imgproxy</A>, you can use that instead.
    </P>

    <H2 id="framework">{sections.framework}</H2>
    <P>
      micro-image has packages for{" "}
      <A href="/install">Next.js, Astro, React, Vue, Svelte, Solid and Preact</A>, and they share
      the same core. The proxy works with any framework, because it only needs a URL.
    </P>

    <H2 id="who">{sections.who}</H2>
    <P>
      micro-image is built first for its maintainer's own sites, and then for developers who want to
      host their own images. A <A href="/roadmap#later">hosted proxy</A> may come later for everyone
      else.
    </P>

    <H2 id="order">{sections.order}</H2>
    <P>When two goals conflict, the one higher on this list wins:</P>
    <List>
      <li>
        <strong className="font-semibold">Trust.</strong> micro-image does what these pages say, and
        every breaking change is in the changelog.
      </li>
      <li>
        <strong className="font-semibold">Speed.</strong> The photo appears as early as possible.{" "}
        <A href="/comparison">The comparison</A> includes the cases where micro-image is slower.
      </li>
      <li>
        <strong className="font-semibold">Ease.</strong> An image only needs a <Code>src</Code> and
        an <Code>alt</Code>.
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
