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
        micro-image also works with an ipx or imgproxy server. Import the provider for the one you
        run, and pass it as <Code>provider</Code>. Each package has a <Code>/providers</Code> path,
        such as <Code>@micro-image/next/providers</Code>. In Astro, <Code>provider</Code> is an
        option of <Code>microImage()</Code>.
      </p>
    </PageHeader>

    <H2 id="imgproxy">{sections.imgproxy}</H2>
    <CodeBlock title="app.tsx" language="tsx">
      {`import { ImageCacheProvider } from "@micro-image/image";
import { imgproxy } from "@micro-image/image/providers";

<ImageCacheProvider provider={imgproxy} cacheProxyUrl="https://imgproxy.example.com">`}
    </CodeBlock>
    <P>
      If you don't set a <Code>format</Code>, the server picks one. imgproxy keeps the original
      format unless you turn on AVIF and WebP:
    </P>
    <CodeBlock title="imgproxy's environment" language="sh">
      {`IMGPROXY_AUTO_AVIF=true
IMGPROXY_AUTO_WEBP=true
IMGPROXY_FORMAT_QUALITY=avif=56`}
    </CodeBlock>
    <P>
      micro-image doesn't sign its URLs, because the signing key would be public. Leave{" "}
      <Code>IMGPROXY_KEY</Code> and <Code>IMGPROXY_SALT</Code> unset, and list the sites imgproxy
      can download from in <Code>IMGPROXY_ALLOWED_SOURCES</Code>.
    </P>
    <P>
      The open-source imgproxy doesn't cache its results, so put a CDN in front of it.{" "}
      <A href="/comparison">The comparison</A> has the load times without one.
    </P>

    <H2 id="ipx">{sections.ipx}</H2>
    <CodeBlock title="app.tsx" language="tsx">
      {`import { ImageCacheProvider } from "@micro-image/image";
import { ipx } from "@micro-image/image/providers";

<ImageCacheProvider provider={ipx} cacheProxyUrl="https://ipx.example.com">`}
    </CodeBlock>
    <P>
      ipx needs no extra settings. It picks AVIF, WebP or JPEG from the browser's{" "}
      <Code>Accept</Code> header. micro-image was tested with ipx 1.3.2, 2.1.2, 3.1.3 and 4.1.0.
    </P>
    <P>
      micro-image keeps the original format when <Code>src</Code> ends in <Code>.gif</Code> or{" "}
      <Code>.svg</Code>, because ipx would turn an animated GIF into a still image and an SVG into
      pixels. If the URL has no extension, set{" "}
      <Code>{`generatorOptions={{ format: "original" }}`}</Code> yourself.
    </P>
    <P>The default quality in ipx is 50 for AVIF and 80 for WebP and JPEG.</P>

    <H2 id="cdn">{sections.cdn}</H2>
    <P>
      ipx and imgproxy send different formats for the same URL, depending on the browser. A CDN in
      front of them has to include the <Code>Accept</Code> header in its cache key. Otherwise it can
      send AVIF to a browser that doesn't support it.
    </P>
  </>
);

Providers.getLayout = docsLayout({
  title: "Image Component for ipx and imgproxy",
  description: "Use micro-image's image component with an ipx or imgproxy server you already run.",
  sections,
});

export default Providers;
