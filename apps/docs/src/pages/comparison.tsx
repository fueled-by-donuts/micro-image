import type { PageWithLayout } from "./_app";
import {
  Code,
  Fold,
  H2,
  List,
  P,
  PageHeader,
  Table,
  TableTitle,
} from "../components/prose.component";
import { layouts, screens, strategies, type Screen } from "../figures/benchmark";
import ContactSheetFigure from "../figures/contact-sheet-figure";
import DownloadFigure from "../figures/download-figure";
import FilmFigure from "../figures/film-figure";
import ScorecardFigure from "../figures/scorecard-figure";
import TrafficFigure from "../figures/traffic-figure";
import docsLayout, { type Sections } from "../layouts/docs";

const sections = {
  bytes: "Bytes: micro-image Downloads the Least in Every Layout",
  time: "Time: micro-image Is Fastest with sizes, and Slower on Phones Without It",
  javascript: "JavaScript: micro-image Adds 1.8 KB gzip",
  cpu: "Proxy CPU: micro-image Makes a Whole srcset with Less than Half of imgproxy's",
  method: "How This Was Measured",
  missing: "Not Measured",
} satisfies Sections;

/** One of the browser benchmark's tables, with micro-image's own row in bold. */
function ScreenTable({ screen, measure }: { screen: Screen; measure: "kb" | "ms" }) {
  const format = (value: number) =>
    `${value.toLocaleString("en-US")} ${measure === "kb" ? "KB" : "ms"}`;
  return (
    <>
      <TableTitle>
        {screen.name}, {screen.width}×{screen.height} at DPR {screen.density}
      </TableTitle>
      <Table
        head={["Component", ...layouts]}
        rows={strategies.map((name, row) => [name, ...screen[measure][row].map(format)])}
        highlight={0}
      />
    </>
  );
}

const Comparison: PageWithLayout = () => (
  <>
    <PageHeader title="Comparison">
      <p>
        micro-image downloads fewer bytes than next/image on every screen and in every layout tested
        here. For a 240px thumbnail on a laptop, micro-image downloads 15 KB and next/image
        downloads 665 KB.
      </p>
      <p>
        micro-image is slower than next/image on phones, and at full width on desktop, when the page
        doesn&apos;t set <Code>sizes</Code>. It also compresses harder, so it scores lower than
        next/image&apos;s AVIF in 40 of 46 quality tests. Its proxy uses 1.5× the memory of
        imgproxy.
      </p>
    </PageHeader>
    <ContactSheetFigure />
    <FilmFigure />
    <DownloadFigure />
    <TrafficFigure />
    <ScorecardFigure />

    <H2 id="bytes">{sections.bytes}</H2>
    <P>
      micro-image downloads less than next/image, @unpic/react and a plain img with{" "}
      <Code>sizes</Code>, on every screen and in every layout. When the image is narrower than the
      screen, micro-image saves by downloading a narrower file. At full width on desktop, every tool
      downloads a file about 1900px wide, and micro-image saves with its AVIF settings.
    </P>
    <P>
      The tables show the kilobytes downloaded for the first image on the page. Every tool gets the
      same source photo, with these settings:
    </P>
    <List>
      <li>
        micro-image: AVIF at quality 50 and effort 3, with half-resolution color (4:2:0), because
        the source JPEG stores its color that way. The "with sizes" row sets a <Code>sizes</Code>{" "}
        that matches the box.
      </li>
      <li>
        micro-image on imgproxy: the same component with <Code>provider="imgproxy"</Code>, on
        imgproxy 4.0.26. imgproxy uses the same quality for each format and the same AVIF effort,
        with <Code>IMGPROXY_AUTO_AVIF</Code> and <Code>IMGPROXY_AUTO_WEBP</Code> on.
      </li>
      <li>
        next/image: <Code>sizes="100vw"</Code>, its usual value when the layout is unknown. The WebP
        row uses the default formats, at quality 75. The AVIF row adds AVIF to{" "}
        <Code>images.formats</Code>, and Next.js encodes it at quality 55 and effort 3, with
        full-resolution color (4:4:4).
      </li>
      <li>
        Plain img with sizes: HTML with a <Code>srcset</Code>, and a <Code>sizes</Code> that matches
        the box. It gets WebP at quality 75.
      </li>
      <li>
        @unpic/react: its Next.js entry, which uses next/image's optimizer and gets WebP at quality
        75. It is given the box's widest width (768px, 632px or 240px) with its{" "}
        <Code>constrained</Code> layout, or its <Code>fullWidth</Code> layout at full width. It
        works out <Code>sizes</Code> from that width.
      </li>
    </List>
    <Fold title="See All 84 Sizes as Tables">
      {screens.map((screen) => (
        <ScreenTable key={screen.name} screen={screen} measure="kb" />
      ))}
    </Fold>
    <P>
      At full width on desktop, micro-image downloads 117 KB, and next/image with AVIF downloads 150
      KB. Both files are about 1900px wide. micro-image loses no quality on this photo: at 1920px,
      both files score 64.5 on SSIMULACRA2, which rates how close an image is to its original. Its
      scores go up to 100, and higher is better.
    </P>
    <P>
      The tables below compare micro-image's AVIF with next/image's files on the same photo, first
      at the same score and then at the same size.
    </P>
    <Fold title="See the Scores as Tables">
      <TableTitle>
        Same SSIMULACRA2 score: bytes micro-image needs to match next/image (lower is better)
      </TableTitle>
      <Table
        head={[
          "Width",
          "next/image AVIF",
          "micro-image AVIF",
          "next/image WebP",
          "micro-image AVIF",
        ]}
        rows={[
          ["1920w", "149.2 KB at 64.5", "119.7 KB (0.80×)", "174.7 KB at 63.3", "113.6 KB (0.65×)"],
          ["1200w", "65.1 KB at 66.7", "53.4 KB (0.82×)", "75.0 KB at 64.9", "49.0 KB (0.65×)"],
          ["828w", "33.7 KB at 69.2", "29.3 KB (0.87×)", "38.1 KB at 66.5", "25.7 KB (0.67×)"],
          ["640w", "22.0 KB at 70.8", "19.8 KB (0.90×)", "24.8 KB at 67.9", "17.4 KB (0.70×)"],
          ["256w", "5.5 KB at 76.0", "5.2 KB (0.95×)", "5.7 KB at 73.3", "4.4 KB (0.78×)"],
        ]}
      />
      <TableTitle>
        Same bytes: SSIMULACRA2 score micro-image reaches at next/image&apos;s size (higher is
        better)
      </TableTitle>
      <Table
        head={[
          "Width",
          "Size",
          "next/image AVIF",
          "micro-image AVIF",
          "Size",
          "next/image WebP",
          "micro-image AVIF",
        ]}
        rows={[
          ["1920w", "149.2 KB", "64.5", "68.6", "174.7 KB", "63.3", "71.4"],
          ["1200w", "65.1 KB", "66.7", "70.7", "75.0 KB", "64.9", "73.3"],
          ["828w", "33.7 KB", "69.2", "71.9", "38.1 KB", "66.5", "74.3"],
          ["640w", "22.0 KB", "70.8", "72.6", "24.8 KB", "67.9", "75.0"],
          ["256w", "5.5 KB", "76.0", "77.5", "5.7 KB", "73.3", "77.8"],
        ]}
      />
    </Fold>
    <P>
      On other images, micro-image's lead over next/image's AVIF is smaller. Across 10 images at
      widths from 256px to 1920px, 46 cases in all, micro-image needs 0.93× the bytes for the same
      score at the median. At the same size, micro-image scores 1.3 points higher. Against
      next/image's WebP, micro-image needs 0.72× the bytes, or scores 7.3 points higher.
    </P>
    <P>
      With the default settings, micro-image's files score lower than next/image's AVIF in 40 of the
      46 cases, by 3.2 points at the median. micro-image encodes at quality 49 or 50, and next/image
      at quality 55. micro-image's files are also 19% smaller at the median. A second metric,
      butteraugli, rates micro-image less well: on the photo at 1920px, micro-image needs 0.93× the
      bytes of next/image's AVIF by butteraugli, and 0.80× by SSIMULACRA2.
    </P>
    <P>
      On images with text, micro-image is about equal to next/image. micro-image uses
      half-resolution color only for a JPEG that already stores its color that way, because it blurs
      the colored edges of small letters. PNG screenshots and diagrams get full-resolution color at
      quality 49. On a diagram with text, micro-image needs 1.02× the bytes of next/image's AVIF at
      1200px, and 0.74× at 1920px. micro-image's worst case of the 46 is a light screenshot of an
      app, where it needs 1.06× the bytes at both widths.
    </P>
    <P>
      At full width on the laptop, part of micro-image's saving comes from a file that is too
      narrow. The box needs 2560px, and micro-image's widest file is 1900px. next/image downloads
      3840px. Everywhere else, micro-image without <Code>sizes</Code> picks a file at most 25% wider
      than the box.
    </P>
    <P>
      On the phone, micro-image downloads a 600px file for the grid cell. @unpic/react downloads
      1200px, 2.4× the width the cell needs, because it uses <Code>sizes="100vw"</Code> below 768px.
      On desktop, @unpic/react downloads the same widths as the plain img with <Code>sizes</Code>,
      and micro-image downloads less because it gets AVIF.
    </P>
    <P>
      With imgproxy, micro-image downloads within 2 KB of what it downloads from its own proxy, on
      every screen and in every layout.
    </P>
    <P>
      For six lazy images in a grid further down the page, micro-image downloads 65 KB on desktop,
      or 67 KB with imgproxy. next/image with <Code>sizes="100vw"</Code> downloads 1,051 KB as WebP
      and 898 KB as AVIF. A plain img with <Code>sizes="auto"</Code> downloads 150 KB, and
      @unpic/react with the cell's width downloads 152 KB. micro-image also uses{" "}
      <Code>sizes="auto"</Code> here, so it saves with AVIF and with a width closer to the cell's.
    </P>

    <H2 id="time">{sections.time}</H2>
    <P>
      The tables show the milliseconds from the page request until the first image finished
      downloading.
    </P>
    <Fold title="See All 84 Times as Tables">
      {screens.map((screen) => (
        <ScreenTable key={screen.name} screen={screen} measure="ms" />
      ))}
    </Fold>
    <P>
      When the page sets <Code>sizes</Code>, micro-image finishes first in every layout, on all five
      screens measured. The <Code>srcset</Code> and <Code>sizes</Code> are in the HTML, so the
      browser requests the image while it reads the page. The lead is smallest for the thumbnail on
      screens with a density of 1: 5 ms ahead of @unpic/react at 1920px, and 2 ms at 1280px.
    </P>
    <P>
      When the page doesn't set <Code>sizes</Code>, micro-image waits for JavaScript to measure the
      box, and only then requests the image. On a phone, micro-image finishes 49–79 ms after
      next/image with WebP, and 60–87 ms after next/image with AVIF. On desktop, micro-image is
      behind only at full width, by 48 ms against WebP and 70 ms against AVIF. In the other three
      layouts on desktop, it finishes 6–37 ms ahead of both.
    </P>
    <P>
      On the laptop, micro-image finishes in 315–397 ms in every layout. next/image takes 650–741
      ms, because it downloads 559–665 KB there.
    </P>
    <P>
      With imgproxy, micro-image is the slowest of the seven rows on desktop (438–1,079 ms) and on
      the phone (501–711 ms). On the laptop, only next/image's thumbnail is slower. The open-source
      imgproxy doesn't cache its results, so it makes a new AVIF from the 5272px photo for every
      load. A CDN in front of it would cache them, and this benchmark had none.
    </P>

    <H2 id="javascript">{sections.javascript}</H2>
    <P>
      micro-image adds 1.8 KB of JavaScript after gzip. next/image adds 6.5 KB, and @unpic/react
      adds 7.8 KB. Each package was bundled with rolldown 1.2.1 from an app with one image, then
      minified, with React left out.
    </P>
    <Table
      head={["Package", "Minified", "gzip", "brotli"]}
      rows={[
        ["@micro-image/image (main, e09a91a)", "3.7 KB", "1.8 KB", "1.6 KB"],
        ["next/image (Next.js 16.2.12)", "17.9 KB", "6.5 KB", "5.8 KB"],
        ["@unpic/react 1.0.2", "23.9 KB", "7.8 KB", "7.1 KB"],
      ]}
    />
    <P>
      next/image's number includes Next.js modules, such as its head manager, that a Next.js app may
      already load. Most of @unpic/react is code for the URLs of every CDN it supports. Its Next.js
      entry, which the tables above use, is 9.1 KB after gzip because it includes next/image.
    </P>

    <H2 id="cpu">{sections.cpu}</H2>
    <P>
      To make a whole <Code>srcset</Code>, micro-image's proxy decodes a photo about three times,
      and imgproxy 4.0.26 decodes it again for every width. For 19 widths of the 5272px photo, from
      100px to 1900px, micro-image uses 42% of imgproxy's CPU for AVIF, 47% for WebP and 49% for
      JPEG.
    </P>
    <TableTitle>All 19 widths of one 5272px photo, CPU per image (lower is better)</TableTitle>
    <Table
      head={[
        "Format",
        "micro-image CPU",
        "imgproxy CPU",
        "micro-image, all 19",
        "imgproxy, all 19",
      ]}
      rows={[
        ["AVIF", "162 ms", "382 ms", "842 KB", "836 KB"],
        ["WebP", "101 ms", "214 ms", "1,244 KB", "1,227 KB"],
        ["JPEG", "77 ms", "155 ms", "1,512 KB", "1,920 KB"],
      ]}
    />
    <P>
      When every request is for a new photo, micro-image has no decoded photo to reuse. micro-image
      then uses 28% less CPU than imgproxy for AVIF and 6% less for PNG, and more for JPEG and WebP.
      The difference is largest for JPEG thumbnails, where micro-image uses 2.1× imgproxy's CPU.
    </P>
    <TableTitle>A new source for every request, CPU per image (lower is better)</TableTitle>
    <Table
      head={["Transform", "micro-image CPU", "imgproxy CPU", "micro-image size", "imgproxy size"]}
      rows={[
        ["1600px JPEG → 400w JPEG", "10.5 ms", "5.0 ms", "9,032 B", "9,666 B"],
        ["1600px JPEG → 400w WebP", "13.9 ms", "12.0 ms", "5,774 B", "5,956 B"],
        ["1600px JPEG → 400w AVIF", "19.4 ms", "26.8 ms", "4,145 B", "4,358 B"],
        ["800px PNG → 400w PNG", "18.4 ms", "19.5 ms", "178,440 B", "178,632 B"],
        ["5272px photo → 1200w JPEG", "202 ms", "158 ms", "92,711 B", "114,687 B"],
        ["5272px photo → 1200w WebP", "230 ms", "220 ms", "76,760 B", "72,910 B"],
      ]}
    />
    <P>
      Both servers ran on the same three cores, with 3 requests at a time. The first table is the
      median of 5 rounds, and the second is the median of 3. imgproxy used micro-image's quality for
      each format and the same AVIF effort. micro-image ran as its container ships, with one libvips
      thread per image.
    </P>
    <P>
      micro-image encodes JPEG with mozjpeg, which makes smaller files and uses more CPU. Compared
      with imgproxy, the thumbnail is 7% smaller for 2.1× the CPU, and the large photo is 19%
      smaller for 1.3× the CPU.
    </P>
    <P>
      micro-image uses less CPU for AVIF because its container has its own build of libvips, with a
      newer AVIF encoder (libaom) than sharp's. With sharp's build, the Node proxy took 42.3 ms for
      the same AVIF thumbnail.
    </P>
    <P>At its peak, micro-image's proxy used about 590 MB of memory, and imgproxy used 390 MB.</P>
    <P>
      micro-image's proxy caches its results, so it answers a repeated request without making the
      file again. It also makes a file only once when the same photo comes from different URLs. The
      open-source imgproxy makes the file again for every request.
    </P>

    <H2 id="method">{sections.method}</H2>
    <List>
      <li>
        Machine: one Intel i9-13900KS, running Docker on WSL2 (Linux 6.18) and Node 24.24.0, on
        2026-12-24. The code is commit <Code>e09a91a</Code> on main. The component is the same in
        version 0.0.5, and 0.0.6 renders the same HTML. micro-image's proxy is the container built
        from <Code>apps/cache-rust/Dockerfile</Code>.
      </li>
      <li>
        Browser numbers: Chromium 141 (Playwright 1.56.1), in a container limited to 16 hardware
        threads that both proxies share. Each number is the median of 3 loads after a warm-up, at 10
        Mbps with 40 ms of latency. Every row uses the same proxy and source photo, except the
        imgproxy row, which uses imgproxy.
      </li>
      <li>
        Proxy numbers: each server ran on three physical cores with their second hardware threads
        idle. The source photos and the load generator, written in Go, ran on a fourth core. Every
        source photo gets a unique comment, so no server can answer from its cache. In the{" "}
        <Code>srcset</Code> table, each round of 19 widths uses one new source.
      </li>
      <li>
        Quality numbers: 10 images at widths from 256px to 1920px, made by micro-image's container
        and by next/image's own optimizer. Each file was scored with SSIMULACRA2 (ssimulacra2_rs
        0.5.2) against a lossless resize. micro-image ran at qualities from 30 to 100, and its size
        at next/image's score is interpolated between them.
      </li>
      <li>
        To run the browser benchmark, use <Code>npm run build</Code>, then{" "}
        <Code>npm run benchmark -w @micro-image/docs</Code>. This starts the Node proxy. Set{" "}
        <Code>BENCH_PROXY_RUNNING=1</Code> to measure a container instead. For the imgproxy row,
        start an imgproxy, set <Code>BENCH_IMGPROXY_URL</Code> to its address and add{" "}
        <Code>shipped-imgproxy</Code> to <Code>BENCH_STRATEGIES</Code>. The proxy and quality
        scripts are in <Code>docs/research/2026-12-24-comparison-rust-proxy</Code>.
      </li>
    </List>

    <H2 id="missing">{sections.missing}</H2>
    <List>
      <li>Safari and Firefox. The browser numbers are from Chromium only.</li>
      <li>The build plugin and its placeholder.</li>
      <li>
        <Code>astro:assets</Code> in the browser.
      </li>
      <li>@unpic/react with a CDN or with ipx. Only its Next.js entry was measured.</li>
      <li>micro-image with ipx, or with imgproxy behind a CDN.</li>
      <li>
        Downloads at equal quality in the browser. The browser tables compare each tool's own
        settings.
      </li>
      <li>Network latency between a proxy and the source photos. Both ran on the same machine.</li>
      <li>Cloudinary and imgix, which need an account.</li>
    </List>
  </>
);

Comparison.getLayout = docsLayout({
  title: "Comparison",
  description:
    "What micro-image downloads, how long it takes and what its proxy costs, measured against next/image, @unpic/react, imgproxy and a plain img.",
  sections: { javascript: "JavaScript", cpu: "Proxy CPU", method: sections.method },
  wide: true,
});

export default Comparison;
