import type { PageWithLayout } from "./_app";
import { A, Code, H2, P, PageHeader } from "../components/prose.component";
import AcceptFigure from "../figures/accept-figure";
import ProxyFigure from "../figures/proxy-figure";
import RulerFigure from "../figures/ruler-figure";
import ShiftFigure from "../figures/shift-figure";
import SplitFigure from "../figures/split-figure";
import TimelineFigure from "../figures/timeline-figure";
import WindowFigure from "../figures/window-figure";
import docsLayout, { type Sections } from "../layouts/docs";

const sections = {
  box: "The Browser Uses the Image's Real Width",
  widths: "The srcset Lists 19 Widths",
  html: "The Photo Loads Before JavaScript Runs",
  shift: "The Text Doesn't Move",
  format: "The Proxy Sends AVIF or WebP",
  proxy: "The Proxy Does Each Step Once",
} satisfies Sections;

const HowItWorks: PageWithLayout = () => (
  <>
    <PageHeader title="How It Works">
      <p>
        The micro-image component tells the browser how wide each image is on the page. The
        micro-image proxy resizes the original to that width and converts it to AVIF or WebP.
      </p>
    </PageHeader>

    <H2 id="box">{sections.box}</H2>
    <P>
      With <Code>srcset</Code>, an image tag lists the same photo at several widths, and the browser
      picks one. The browser picks before it knows the layout, so it relies on <Code>sizes</Code>,
      which says how wide the image will be. Without <Code>sizes</Code>, the browser assumes the
      image is as wide as the window.
    </P>
    <P>
      Most images are narrower than the window. In the example below, the photo is in a grid with
      one, two or three columns. Each time a wider window adds a column, the photo gets narrower.
    </P>
    <WindowFigure />
    <P>
      You can write a <Code>sizes</Code> that matches this layout, and the browser then picks the
      right file. You have to update it every time the CSS changes, and nothing warns you when it is
      wrong.
    </P>
    <P>
      micro-image writes <Code>sizes="auto, 100vw"</Code>, which tells the browser to use the
      image's real width. This works in Chrome and Edge 126, Firefox 150 and Safari 27. Older
      browsers use <Code>100vw</Code>, and download a file as wide as the window.
    </P>

    <H2 id="widths">{sections.widths}</H2>
    <P>
      micro-image lists 19 widths in <Code>srcset</Code>, from 100 to 1900 pixels. The browser picks
      the first one that is wide enough. With fewer widths, that file is often much wider than the
      image, and the extra pixels are wasted.
    </P>
    <P>
      When micro-image knows a photo is wider than 1900 pixels, because the build plugin read it or
      the proxy was asked, it adds up to 10 wider files, up to 3840 pixels, for wide images on sharp
      screens.
    </P>
    <RulerFigure />
    <P>
      On a page with twelve images, the longer list adds 27 KB of HTML, or 1.1 KB after gzip. The 10
      wider files add 1.2 KB per image, or about 60 bytes after gzip.
    </P>

    <H2 id="html">{sections.html}</H2>
    <P>
      On a phone, it can take most of a second before the page's JavaScript runs. micro-image puts
      the <Code>srcset</Code> in the HTML, so the browser can pick a file and request it before
      that.
    </P>
    <TimelineFigure />
    <P>
      For the photo at the top of the page, set <Code>loading="eager"</Code> and <Code>sizes</Code>,
      so the browser requests it while it reads the HTML. Without <Code>sizes</Code>, an eager image
      loads just as early, but the browser downloads a file as wide as the window. If you can't
      write <Code>sizes</Code> for a narrower image, keep the default <Code>loading</Code>.
    </P>
    <P>
      This needs a server that sends the page's HTML, as Next.js and Astro do. If your app builds
      the page in the browser, the photo waits for JavaScript. In this example, it appears 444 ms
      later.
    </P>

    <H2 id="shift">{sections.shift}</H2>
    <P>
      micro-image reserves a box with the photo's proportions, so the text below doesn't move when
      the photo arrives. <A href="/build-plugin">The build plugin</A> reads the proportions from the
      file. For other photos, you set <Code>width</Code> and <Code>height</Code>.
    </P>
    <ShiftFigure />

    <H2 id="format">{sections.format}</H2>
    <P>
      Browsers list the image formats they support in the <Code>Accept</Code> header of each
      request. The proxy sends AVIF if it is on the list, then WebP, then the original's format. The
      URL is the same for every browser.
    </P>
    <AcceptFigure />
    <P>
      In this example, the AVIF is about half the size of the JPEG. Drag the line to compare them:
    </P>
    <SplitFigure />

    <H2 id="proxy">{sections.proxy}</H2>
    <P>
      To make a file, the proxy downloads the original, decodes it and encodes it at the new width.
      The proxy does each step once, shares it between the requests that need it, and keeps the
      result for later requests.
    </P>
    <ProxyFigure />
    <P>
      This saves the most on small files. For files 100 to 190 pixels wide, made from the photo on
      this page, the proxy uses 3 ms of CPU time per file. Decoding the photo again for each file
      takes 53 ms.
    </P>
    <P>
      Next, <A href="/install">install micro-image</A> or see{" "}
      <A href="/proxy">the proxy's settings</A>.
    </P>
  </>
);

HowItWorks.getLayout = docsLayout({
  title: "How srcset and sizes Pick an Image",
  description:
    "How micro-image picks a file for the box an image sits in, and how the proxy makes it: seven figures you can drag, play and resize.",
  sections,
  wide: true,
});

export default HowItWorks;
