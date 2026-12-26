import type { PageConfig } from "next";
import type { PageWithLayout } from "./_app";
import CodeBlock from "../components/code-block.component";
import { A, Code, H2, P, PageHeader } from "../components/prose.component";
import docsLayout, { type Sections } from "../layouts/docs";

// static markup and plain links: nothing to hydrate, so ship no JavaScript
export const config: PageConfig = { unstable_runtimeJS: false };

const sections = {
  imgproxy: "imgproxy",
  ipx: "ipx",
  cdn: "Behind a CDN",
} satisfies Sections;

const Providers: PageWithLayout = () => (
  <>
    <PageHeader title="ipx and imgproxy">
      <p>
        If you already run ipx or imgproxy, micro-image can use it in place of its own proxy. The
        component stays the same. Name the server in <Code>provider</Code>, and micro-image writes
        its URLs. In Astro, <Code>provider</Code> is an option of <Code>microImage()</Code>.
      </p>
    </PageHeader>

    <H2 id="imgproxy">{sections.imgproxy}</H2>
    <CodeBlock title="app.tsx" language="tsx">
      {`<ImageCacheProvider provider="imgproxy" cacheProxyUrl="https://imgproxy.example.com">`}
    </CodeBlock>
    <P>
      Without a <Code>format</Code>, micro-image leaves the choice to the server. imgproxy keeps the
      original's format until you turn the others on:
    </P>
    <CodeBlock title="imgproxy's environment" language="sh">
      {`IMGPROXY_AUTO_AVIF=true
IMGPROXY_AUTO_WEBP=true
IMGPROXY_FORMAT_QUALITY=avif=50`}
    </CodeBlock>
    <P>
      micro-image writes unsigned URLs, because a signing key in the page would be public. Run
      imgproxy with no <Code>IMGPROXY_KEY</Code> and no <Code>IMGPROXY_SALT</Code>, and limit what
      it may fetch with <Code>IMGPROXY_ALLOWED_SOURCES</Code>.
    </P>
    <P>
      The open-source imgproxy doesn't keep the files it makes, so it makes each one again for every
      visitor unless a CDN keeps them. <A href="/comparison">The comparison</A> has the timings.
    </P>

    <H2 id="ipx">{sections.ipx}</H2>
    <CodeBlock title="app.tsx" language="tsx">
      {`<ImageCacheProvider provider="ipx" cacheProxyUrl="https://ipx.example.com">`}
    </CodeBlock>
    <P>
      ipx needs no setting for the format. micro-image asks for <Code>format_auto</Code>, and ipx
      picks AVIF, WebP or JPEG from the browser's <Code>Accept</Code> header. This was checked on
      ipx 1.3.2, 2.1.2, 3.1.3 and 4.1.0.
    </P>
    <P>
      A <Code>src</Code> that ends in <Code>.gif</Code> or <Code>.svg</Code> keeps its format,
      because ipx would turn an animated GIF into a still and an SVG into pixels. If your URL has no
      extension, say so yourself with <Code>{`generatorOptions={{ format: "original" }}`}</Code>.
    </P>
    <P>
      Without a <Code>quality</Code>, ipx uses 50 for AVIF and 80 for WebP and JPEG.
    </P>

    <H2 id="cdn">{sections.cdn}</H2>
    <P>
      Both servers answer the same URL with different formats, as micro-image's proxy does. A CDN in
      front of them needs <Code>Accept</Code> in its cache key, or it will send one browser's AVIF
      to another that can't show it.
    </P>
  </>
);

Providers.getLayout = docsLayout({
  title: "ipx and imgproxy",
  description: "Use micro-image's image component with an ipx or imgproxy server you already run.",
  sections,
});

export default Providers;
