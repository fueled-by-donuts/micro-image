import type { PageWithLayout } from "./_app";
import { A, Code, Contents, H2, P, PageHeader } from "../components/prose.component";
import AcceptFigure from "../figures/accept-figure";
import ProxyFigure from "../figures/proxy-figure";
import RulerFigure from "../figures/ruler-figure";
import ShiftFigure from "../figures/shift-figure";
import SplitFigure from "../figures/split-figure";
import TimelineFigure from "../figures/timeline-figure";
import WindowFigure from "../figures/window-figure";
import docsLayout, { type Sections } from "../layouts/docs";

const sections = {
  box: "The Box Is Narrower Than the Window",
  widths: "A File Every 100 Pixels",
  html: "The Photo Starts Loading Before the Script Runs",
  shift: "The Text Stays Where It Is",
  format: "Each Browser Gets the Best Format It Can Show",
  proxy: "The Proxy Does Each Step Once",
} satisfies Sections;

const HowItWorks: PageWithLayout = () => (
  <>
    <PageHeader title="How It Works">
      <p>
        micro-image is a component and a proxy. The component tells the browser how wide each image
        is on the page. The proxy makes a file for that width, in a format the browser can show.
      </p>
    </PageHeader>
    <Contents sections={sections} />

    <H2 id="box">{sections.box}</H2>
    <P>
      An image tag can offer the same photo at several widths, in <Code>srcset</Code>. The browser
      picks one before it knows the layout, so it goes by <Code>sizes</Code>, where the page says
      how wide the image will be. Without <Code>sizes</Code>, it assumes the image fills the window.
    </P>
    <P>
      Most images don't. In the page below, the photo sits in a grid with one, two or three columns.
      Its box grows, then drops back each time a column is added, while the window only grows.
    </P>
    <WindowFigure />
    <P>
      You can describe that layout in <Code>sizes</Code> by hand, and the browser then picks well.
      The description has to change every time the CSS does, and no error shows up when it doesn't.
    </P>
    <P>
      micro-image writes <Code>sizes="auto, 100vw"</Code> instead. <Code>auto</Code> tells the
      browser to use the width it has just laid out. Chrome and Edge 126, Firefox 150 and Safari 27
      support it. An older browser reads the <Code>100vw</Code> and downloads a file as wide as the
      window.
    </P>

    <H2 id="widths">{sections.widths}</H2>
    <P>
      The proxy can make any width, so micro-image offers 19 of them, from 100 to 1900 pixels. The
      browser takes the first one that covers the box. With fewer widths the gaps are bigger, and
      everything between the box and the next file is downloaded for nothing.
    </P>
    <RulerFigure />
    <P>
      The longer list costs little. On a page with twelve images it adds 27 KB of HTML, which gzip
      brings down to 1.1 KB.
    </P>

    <H2 id="html">{sections.html}</H2>
    <P>
      On a phone, it can take most of a second before the page's JavaScript runs. micro-image puts
      the <Code>srcset</Code> in the HTML, so the browser can choose a file and ask for it without
      waiting.
    </P>
    <TimelineFigure />
    <P>
      For a photo at the top of the page, set <Code>loading="eager"</Code> and write{" "}
      <Code>sizes</Code>. The browser then asks for it while it is still reading the HTML. If you
      can't write <Code>sizes</Code>, leave the default. With <Code>eager</Code> alone, the React
      component has to measure the box in JavaScript, and here the photo shows up half a second
      later.
    </P>

    <H2 id="shift">{sections.shift}</H2>
    <P>
      micro-image knows the shape of a photo before it arrives, and keeps a box of that shape free.
      The text under it starts where it will stay. In Next.js and Astro,{" "}
      <A href="/build-plugin">the build</A> reads the shape from the file. Otherwise you write it,
      in <Code>width</Code> and <Code>height</Code>. Your layout sets the size.
    </P>
    <ShiftFigure />

    <H2 id="format">{sections.format}</H2>
    <P>
      Browsers list the formats they can show in the <Code>Accept</Code> header of every image
      request. The proxy answers with AVIF when it is on the list, then WebP, then the format of the
      original. The URL stays the same, so the page doesn't have to know.
    </P>
    <AcceptFigure />
    <P>
      The AVIF is about half the size of the JPEG here. This is what they look like side by side:
    </P>
    <SplitFigure />

    <H2 id="proxy">{sections.proxy}</H2>
    <P>
      To send a file, the proxy downloads the original, decodes it, and encodes the new width. Large
      photos are slow to decode, and most visitors ask for the same few files. So every request that
      needs a step shares it, and what comes out is kept for the next one.
    </P>
    <ProxyFigure />
    <P>
      The saving is largest for small files. Cut from the photo on this page, files 100 to 190
      pixels wide take 3 ms of processor time each. When each file decodes the photo again, they
      take 53 ms.
    </P>
    <P>
      <A href="/install">Install both</A>, or see <A href="/proxy">the proxy's settings</A>.
    </P>
  </>
);

HowItWorks.getLayout = docsLayout({
  title: "How It Works",
  description:
    "How micro-image picks a file for the box an image sits in, and how the proxy makes it: seven figures you can drag, play and resize.",
  wide: true,
});

export default HowItWorks;
