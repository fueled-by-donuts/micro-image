import React from "react";
import type { PageWithLayout } from "./_app";
import {
  A,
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
import ThreeNumbersFigure from "../figures/three-numbers-figure";
import docsLayout, { type Sections } from "../layouts/docs";
import { nav } from "../layouts/nav";

const sections = {
  time: "Time: micro-image Leads WebP, and Trails next/image With AVIF",
  bytes: "Bytes: micro-image Downloads Less Than WebP, but Often More Than next/image's AVIF",
  javascript: "JavaScript: micro-image Adds 2.1 KB gzip",
  cpu: "Proxy CPU: micro-image Makes a Whole srcset with 31–42% of imgproxy's",
  method: "How This Was Measured",
  missing: "Not Measured",
} satisfies Sections;

const versus = nav.find(({ title }) => title === "Compare")!;

const ms = (...values: number[]) => values.map((value) => `${value.toLocaleString("en-US")} ms`);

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
        micro-image loads the first photo faster than next/image with its default WebP in nine of
        the 12 tests here, and within 3 ms of it in the other three. For a 768px photo in an article
        on a laptop, micro-image takes 176 ms and next/image takes 229 ms.
      </p>
      <p>
        With AVIF turned on, next/image is faster more often. It finishes 5–34 ms before micro-image
        in six of the 12 tests, and the two are within 2 ms in four. micro-image is ahead in two, by
        25 and 204 ms. In the second of those, micro-image&apos;s photo is too narrow for the
        screen.
      </p>
      <p>
        The size of the file decides most of these times. At the default settings,
        micro-image&apos;s AVIF is 1.32× the size of next/image&apos;s at the median of 46 quality
        tests, and scores 6.0 points higher on SSIMULACRA2, where 100 is the best. At the same
        score, both need the same bytes. micro-image adds 2.1 KB of JavaScript to the page, and
        next/image adds 6.6 KB. Its proxy uses 1.7× the memory of imgproxy.
      </p>
    </PageHeader>
    <ThreeNumbersFigure />
    <P>
      micro-image also has a page against each tool, where both load in your browser:{" "}
      {versus.links.map(({ href, label }, index) => (
        <React.Fragment key={href}>
          {index > 0 && (index === versus.links.length - 1 ? " and " : ", ")}
          <A href={href}>{label.replace("vs ", "")}</A>
        </React.Fragment>
      ))}
      .
    </P>

    <H2 id="time">{sections.time}</H2>
    <P>
      The tables show the milliseconds from the page request until the first image finished
      downloading. Every tool is told how wide the image is on the page.
    </P>
    <Fold title="See All 72 Times as Tables">
      {screens.map((screen) => (
        <ScreenTable key={screen.name} screen={screen} measure="ms" />
      ))}
    </Fold>
    <P>
      Against next/image&apos;s WebP, micro-image gains the most on the laptop, where it finishes
      9–400 ms earlier. On the phone it finishes 3–18 ms earlier. On desktop it finishes 18 ms
      earlier at full width and 7 ms earlier in the 768px column. In the two smaller desktop
      layouts, the two are within 3 ms.
    </P>
    <P>
      Against next/image with AVIF, micro-image is behind on desktop and in most phone layouts. On
      desktop, next/image finishes 34 ms earlier at full width and 2–8 ms earlier in the other
      layouts. On the phone, it finishes 7–14 ms earlier in three layouts, and 1 ms later in the
      grid cell. On the laptop, micro-image is 25 ms ahead in the grid cell, because next/image
      picks a 1920px file where the cell needs 1232px. The column and the thumbnail are ties there.
    </P>
    <P>
      At full width on the laptop, micro-image finishes 204 ms before next/image&apos;s AVIF, but it
      sends a narrower file than the screen can show. The box needs 2560px. Without its build
      plugin, as in this test, micro-image&apos;s widest file is 1900px, and next/image downloads
      3840px. The plugin adds files up to 3840px. They take longer to download, and this test
      didn&apos;t time them.
    </P>
    <P>
      Every tool asks for the image at the same moment and at a high priority, so the server sends
      it before the page&apos;s scripts. The time after that depends on the size of the file.
      next/image, @unpic/react and the plain img finish within 9 ms of each other when they download
      the same file. In two more runs without imgproxy, every gap over 3 ms between micro-image and
      another tool pointed the same way.
    </P>
    <P>
      The gaps grow on a slower connection, in both directions. On slow 4G (1.6 Mbps), a 768px photo
      on the laptop takes 0.87 s with micro-image, 1.20 s with next/image and 0.87 s with its AVIF.
      The desktop grid cell takes 0.46 s with micro-image and 0.42 s with next/image&apos;s AVIF. On
      Wi-Fi (50 Mbps), the photo on the laptop takes 64 ms, 75 ms and 64 ms, and most of the other
      gaps are a few milliseconds.
    </P>
    <P>
      With imgproxy, micro-image is the slowest of the six rows in every test (225–930 ms). The
      open-source imgproxy doesn&apos;t cache its results, so it makes a new AVIF from the 5272px
      photo for every load. A CDN in front of it would cache them, and this benchmark had none.
    </P>

    <H2 id="bytes">{sections.bytes}</H2>
    <P>
      micro-image downloads less than next/image&apos;s WebP, @unpic/react and a plain img in 11 of
      the 12 tests, and the same 6 KB for the desktop thumbnail. Against next/image with AVIF,
      micro-image downloads more in eight tests, by only 1 KB in the laptop&apos;s 768px column, and
      less in four. In those four, it picks a file closer to the image&apos;s width.
    </P>
    <P>
      The tables show the kilobytes downloaded for the first image on the page. Every tool gets the
      same source photo, with these settings:
    </P>
    <List>
      <li>
        micro-image: AVIF at quality 56 and effort 3, with half-resolution color (4:2:0), because
        the source JPEG stores its color that way. Its <Code>sizes</Code> matches the box.
      </li>
      <li>
        micro-image on imgproxy: the same component with <Code>{`provider={imgproxy}`}</Code>, on
        imgproxy 4.0.26. imgproxy uses the same quality for each format and the same AVIF effort,
        with <Code>IMGPROXY_AUTO_AVIF</Code> and <Code>IMGPROXY_AUTO_WEBP</Code> on.
      </li>
      <li>
        next/image: the same <Code>sizes</Code> as micro-image, with{" "}
        <Code>loading=&quot;eager&quot;</Code> and <Code>fetchPriority=&quot;high&quot;</Code>, as
        the Next.js docs recommend. The first row uses the default format, WebP at quality 75. The
        AVIF row adds AVIF to <Code>images.formats</Code>. Next.js 16.5.3 then encodes it at quality
        47 and effort 3, with full-resolution color (4:4:4).
      </li>
      <li>
        Plain img: HTML with a <Code>srcset</Code>, and the same <Code>sizes</Code>. It gets WebP at
        quality 75.
      </li>
      <li>
        @unpic/react: its Next.js entry, which uses next/image's optimizer and gets WebP at quality
        75. It is given the box's widest width (768px, 632px or 240px) with its{" "}
        <Code>constrained</Code> layout, or its <Code>fullWidth</Code> layout at full width. It
        works out <Code>sizes</Code> from that width.
      </li>
    </List>
    <Fold title="See All 72 Sizes as Tables">
      {screens.map((screen) => (
        <ScreenTable key={screen.name} screen={screen} measure="kb" />
      ))}
    </Fold>
    <P>
      At full width on desktop, micro-image downloads 151 KB, and next/image with AVIF downloads 106
      KB. Both files are about 1900px wide. micro-image&apos;s is larger because it is encoded at a
      higher quality: at 1920px, it scores 69.1 on SSIMULACRA2 and next/image&apos;s scores 62.0.
      SSIMULACRA2 rates how close an image is to its original. Its scores go up to 100, and higher
      is better.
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
          ["1920w", "106.5 KB at 62.0", "107.4 KB (1.01×)", "174.7 KB at 63.3", "113.6 KB (0.65×)"],
          ["1200w", "45.7 KB at 63.7", "46.6 KB (1.02×)", "75.0 KB at 64.9", "49.1 KB (0.65×)"],
          ["828w", "23.1 KB at 64.6", "23.4 KB (1.01×)", "38.1 KB at 66.5", "25.7 KB (0.67×)"],
          ["640w", "14.7 KB at 64.8", "15.0 KB (1.02×)", "24.8 KB at 67.9", "17.4 KB (0.70×)"],
          ["256w", "3.5 KB at 68.3", "3.5 KB (1.00×)", "5.7 KB at 73.3", "4.5 KB (0.79×)"],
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
          ["1920w", "106.5 KB", "62.0", "61.8", "174.7 KB", "63.3", "71.4"],
          ["1200w", "45.7 KB", "63.7", "63.2", "75.0 KB", "64.9", "73.2"],
          ["828w", "23.1 KB", "64.6", "64.4", "38.1 KB", "66.5", "74.2"],
          ["640w", "14.7 KB", "64.8", "64.5", "24.8 KB", "67.9", "74.9"],
          ["256w", "3.5 KB", "68.3", "68.3", "5.7 KB", "73.3", "77.8"],
        ]}
      />
    </Fold>
    <P>
      Other images give the same result. Across 10 images at widths from 256px to 1920px, 46 cases
      in all, micro-image&apos;s AVIF needs 0.98–1.04× the bytes of next/image&apos;s for the same
      score, and 1.00× at the median. Photos, screenshots and diagrams with text all fall in that
      range. Against next/image&apos;s WebP, micro-image needs 0.72× the bytes at the median, or
      scores 7.3 points higher at the same size. A second metric, butteraugli, agrees on the AVIF
      (0.99×) and gives micro-image a smaller lead over the WebP (0.77×).
    </P>
    <P>
      With the default settings, micro-image trades bytes for quality. Its files score higher than
      next/image&apos;s AVIF in all 46 cases, by 6.0 points at the median, and are 1.32× the size.
      Against the WebP, they score higher in 40 cases, by 4.7 points at the median, and are 0.84×
      the size. To get files about as small as next/image&apos;s AVIF,{" "}
      <A href="/usage#quality">set a lower quality</A>.
    </P>
    <P>
      micro-image uses half-resolution color only for a JPEG that already stores its color that way,
      because it blurs the colored edges of small letters. PNG screenshots and diagrams get
      full-resolution color at quality 55.
    </P>
    <P>
      Except at full width on the laptop, micro-image picks a file at most 25% wider than the box
      needs.
    </P>
    <P>
      On the phone, micro-image downloads a 500px file for the grid cell. @unpic/react downloads
      1200px, 2.4× the width the cell needs, because it uses <Code>sizes="100vw"</Code> below 768px.
    </P>
    <P>
      With imgproxy, micro-image downloads within 4 KB of what it downloads from its own proxy, on
      every screen and in every layout.
    </P>
    <P>
      For six lazy images in a grid further down the page, micro-image downloads 79 KB on desktop,
      or 81 KB with imgproxy. next/image downloads 149 KB as WebP and 88 KB as AVIF, and a plain img
      and @unpic/react download 149 KB. All except @unpic/react use <Code>sizes="auto"</Code> here.
    </P>

    <H2 id="javascript">{sections.javascript}</H2>
    <P>
      micro-image adds 2.1 KB of JavaScript after gzip. next/image adds 6.6 KB, and @unpic/react
      adds 7.8 KB. Each package was bundled with rolldown 1.2.1 from an app with one image, then
      minified, with React left out.
    </P>
    <Table
      head={["Package", "Minified", "gzip", "brotli"]}
      rows={[
        ["@micro-image/image 0.0.14", "4.2 KB", "2.1 KB", "1.9 KB"],
        ["next/image (Next.js 16.5.3)", "18.4 KB", "6.6 KB", "5.9 KB"],
        ["@unpic/react 1.0.2", "24.0 KB", "7.8 KB", "7.1 KB"],
      ]}
    />
    <P>
      next/image's number includes Next.js modules, such as its head manager, that a Next.js app may
      already load. Most of @unpic/react is code for the URLs of every CDN it supports. Its Next.js
      entry, which the tables above use, is 9.3 KB after gzip because it includes next/image.
    </P>

    <H2 id="cpu">{sections.cpu}</H2>
    <P>
      To make a whole <Code>srcset</Code>, micro-image's proxy decodes a photo about three times,
      and imgproxy 4.0.26 decodes it again for every width. For 19 widths of the 5272px photo, from
      100px to 1900px, micro-image uses 39% of imgproxy's CPU for AVIF, 42% for WebP and 31% for
      JPEG.
    </P>
    <P>
      The proxy numbers on this page are from 2026-12-27, when both proxies made AVIF at quality 50.
      At quality 56, micro-image uses about 5% more CPU for one AVIF, and 41% of imgproxy&apos;s CPU
      for the 19 widths. JPEG and WebP didn&apos;t change. The new run shared the machine with other
      work, so it gives these ratios and no new times. The AVIF files are larger now: 1,071 KB for
      micro-image&apos;s 19 widths, and 1,061 KB for imgproxy&apos;s.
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
        ["AVIF", "150 ms", "384 ms", "842 KB", "836 KB"],
        ["WebP", "89 ms", "211 ms", "1,244 KB", "1,227 KB"],
        ["JPEG", "48 ms", "154 ms", "1,512 KB", "1,920 KB"],
      ]}
    />
    <P>
      When every request is for a new photo, micro-image has no decoded photo to reuse. micro-image
      still uses less CPU than imgproxy in four of the six rows below: 28% less for the AVIF, 24%
      less for the PNG, and 16% and 20% less for the two made from the 5272px photo. micro-image
      uses more for thumbnails of a 1600px JPEG: 1.8× for JPEG and 1.13× for WebP.
    </P>
    <TableTitle>A new source for every request, CPU per image (lower is better)</TableTitle>
    <Table
      head={["Transform", "micro-image CPU", "imgproxy CPU", "micro-image size", "imgproxy size"]}
      rows={[
        ["1600px JPEG → 400w JPEG", "8.8 ms", "5.0 ms", "9,032 B", "9,666 B"],
        ["1600px JPEG → 400w WebP", "13.5 ms", "11.9 ms", "5,774 B", "5,956 B"],
        ["1600px JPEG → 400w AVIF", "18.9 ms", "26.4 ms", "4,145 B", "4,358 B"],
        ["800px PNG → 400w PNG", "15.0 ms", "19.7 ms", "178,440 B", "178,632 B"],
        ["5272px photo → 1200w JPEG", "131 ms", "156 ms", "92,711 B", "114,687 B"],
        ["5272px photo → 1200w WebP", "176 ms", "220 ms", "76,760 B", "72,910 B"],
      ]}
    />
    <P>
      Across 12 kinds of source image, micro-image's proxy uses less CPU than next/image in all 34
      conversions measured, and the least of the four servers in 29. imgproxy uses less in the other
      five: an ordinary or P3 photo from JPEG to JPEG or WebP, and a GIF screenshot that stays a
      GIF. ipx also uses less for the ordinary photo from JPEG to JPEG. @unpic/react only writes
      URLs, so its CPU is that of the server behind it.
    </P>
    <Fold title="See All 34 Conversions as Tables">
      <P>Every source is 1600px wide, except the camera photo. Every result is 800px wide.</P>
      <TableTitle>To AVIF, CPU per image (lower is better)</TableTitle>
      <Table
        head={["Source", "micro-image", "next/image", "ipx", "imgproxy"]}
        rows={[
          ["Camera photo, 5272px JPEG", ...ms(168, 417, 1328, 286)],
          ["Photo, JPEG", ...ms(83, 251, 1183, 146)],
          ["iPhone colors (P3), JPEG", ...ms(89, 272, 1222, 150)],
          ["Print colors (CMYK), JPEG", ...ms(120, 521, 1331, 246)],
          ["Photo, PNG", ...ms(106, 280, 1210, 166)],
          ["Screenshot, PNG", ...ms(89, 234, 787, 157)],
          ["Transparent photo, PNG", ...ms(129, 324, 1330, 200)],
          ["16-bit photo, PNG", ...ms(117, 311, 1334, 177)],
          ["Photo, WebP", ...ms(102, 283, 1259, 168)],
          ["Transparent photo, WebP", ...ms(117, 293, 1258, 183)],
          ["Photo, still GIF", ...ms(99, 263, 1202, 160)],
          ["Screenshot, still GIF", ...ms(89, 239, 789, 163)],
        ]}
      />
      <TableTitle>To WebP, CPU per image (lower is better)</TableTitle>
      <Table
        head={["Source", "micro-image", "next/image", "ipx", "imgproxy"]}
        rows={[
          ["Camera photo, 5272px JPEG", ...ms(129, 216, 207, 178)],
          ["Photo, JPEG", ...ms(40, 44, 42, 37)],
          ["iPhone colors (P3), JPEG", ...ms(45, 61, 61, 41)],
          ["Print colors (CMYK), JPEG", ...ms(68, 162, 154, 78)],
          ["Photo, PNG", ...ms(51, 66, 62, 56)],
          ["Screenshot, PNG", ...ms(28, 32, 30, 30)],
          ["Transparent photo, PNG", ...ms(107, 133, 124, 121)],
          ["16-bit photo, PNG", ...ms(62, 102, 90, 70)],
          ["Photo, WebP", ...ms(44, 53, 51, 52)],
          ["Transparent photo, WebP", ...ms(89, 99, 97, 99)],
          ["Photo, still GIF", ...ms(45, 53, 51, 49)],
          ["Screenshot, still GIF", ...ms(30, 33, 33, 32)],
        ]}
      />
      <TableTitle>In the source&apos;s own format, CPU per image (lower is better)</TableTitle>
      <Table
        head={["Source", "micro-image", "next/image", "ipx", "imgproxy"]}
        rows={[
          ["Camera photo, 5272px JPEG", ...ms(106, 212, 183, 148)],
          ["Photo, JPEG", ...ms(19, 40, 18, 8)],
          ["iPhone colors (P3), JPEG", ...ms(25, 57, 36, 12)],
          ["Print colors (CMYK), JPEG", ...ms(48, 159, 130, 50)],
          ["Photo, PNG", ...ms(55, 459, 472, 73)],
          ["Screenshot, PNG", ...ms(14, 45, 33, 17)],
          ["Transparent photo, PNG", ...ms(62, 938, 1055, 88)],
          ["16-bit photo, PNG", ...ms(68, 515, 545, 86)],
          ["Photo, still GIF", ...ms(50, 105, 108, 59)],
          ["Screenshot, still GIF", ...ms(28, 53, 45, 26)],
        ]}
      />
    </Fold>
    <P>
      The files differ in size too. Next.js 16.2.12, which these CPU numbers are for, encodes AVIF
      at quality 55 with full-resolution color, and its files are up to 14% larger than
      micro-image's at quality 56. Next.js 16.5.3 makes smaller ones, at quality 47. next/image and
      ipx reduce a PNG to 256 colors, which takes more CPU and makes files 3.3–5.5× smaller.
      micro-image and imgproxy keep every color.
    </P>
    <P>
      All servers ran on the same three cores, with 3 requests at a time, and each number is the
      median of 5 rounds. imgproxy used micro-image's quality for each format and the same AVIF
      effort. micro-image ran as its container ships, with one libvips thread per image.
    </P>
    <P>
      micro-image encodes JPEG with mozjpeg, which makes smaller files and uses more CPU. Compared
      with imgproxy, the thumbnail is 7% smaller for 1.8× the CPU. The large photo is 19% smaller,
      and micro-image still uses less CPU there, because its proxy reads the large original with
      less CPU.
    </P>
    <P>
      micro-image's container has its own build of libvips, with a newer AVIF encoder (libaom) than
      sharp's and faster versions of seven image libraries. Only the amd64 container has this build.
      The arm64 one uses sharp's.
    </P>
    <P>At its peak, micro-image's proxy used about 710 MB of memory, and imgproxy used 410 MB.</P>
    <P>
      micro-image's proxy caches its results, so it answers a repeated request without making the
      file again. It also makes a file only once when the same photo comes from different URLs. The
      open-source imgproxy makes the file again for every request.
    </P>

    <H2 id="method">{sections.method}</H2>
    <List>
      <li>
        Machine: one Intel i9-13900KS, running Docker on WSL2 (Linux 6.18) and Node 24.
        micro-image's proxy is its container, built from <Code>apps/cache-rust/Dockerfile</Code>.
        The load times are for version 0.0.13 of the component, and the JavaScript sizes for 0.0.14.
        next/image is the one in Next.js 16.5.3, except in the proxy numbers.
      </li>
      <li>
        Dates: the load times, the photo sizes, the scores and the JavaScript sizes are from
        2027-01-01, with AVIF at quality 56. The proxy numbers are from 2026-12-27, at commit{" "}
        <Code>6d40af1</Code>.
      </li>
      <li>
        Browser numbers: Chromium 141 (Playwright 1.56.1), in a container limited to 16 hardware
        threads that micro-image&apos;s proxy and imgproxy share. Each number is the median of 9
        loads after a warm-up, at 10 Mbps with 40 ms of latency. The slow 4G and Wi-Fi numbers, and
        the two repeats, are the median of 5 loads. The pages load over HTTP/2, from a server that
        sends the files with the highest priority first. The page and every image server share one
        address, so the browser opens one connection for every tool. In the phone&apos;s grid cell,
        next/image with WebP took 123 ms here and 113 ms in both repeats.
      </li>
      <li>
        Proxy numbers: each server ran on three physical cores with their second hardware threads
        idle. The source photos and the load generator ran on a fourth core. Every source photo gets
        unique bytes, so no server can answer from its cache. In the <Code>srcset</Code> table, each
        round of 19 widths uses one new source. The other servers are imgproxy 4.0.26, next/image
        from Next.js 16.2.12 and ipx 4.1.0.
      </li>
      <li>
        Quality numbers: 10 images at widths from 256px to 1920px, made by micro-image's container
        and by next/image's own optimizer. Each file was scored with SSIMULACRA2 and butteraugli,
        both from libjxl, against a lossless resize. micro-image ran at qualities from 30 to 100,
        and its size at next/image's score is interpolated between them.
      </li>
      <li>
        To run the browser benchmark, use <Code>npm run build</Code>, then{" "}
        <Code>npm run benchmark -w @micro-image/docs</Code>. This starts the Node version of
        micro-image&apos;s proxy. Set <Code>BENCH_PROXY_RUNNING=1</Code> to measure a container
        instead. For the imgproxy row, start an imgproxy, set <Code>BENCH_IMGPROXY_URL</Code> to its
        address and add <Code>shipped-imgproxy+sizes</Code> to <Code>BENCH_STRATEGIES</Code>. The
        proxy scripts are in <Code>docs/research/2026-12-27-comparison-faster-libraries</Code>, and
        the quality scripts are in <Code>docs/research/2027-01-01-comparison-http2</Code>.
      </li>
    </List>

    <H2 id="missing">{sections.missing}</H2>
    <List>
      <li>Safari and Firefox. The browser numbers are from Chromium only.</li>
      <li>
        A proxy on its own domain. The browser then opens a second connection before the first photo
        arrives, and these numbers don't include it.
      </li>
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
  title: "Image Component Benchmarks",
  description:
    "What micro-image downloads, how long it takes and what its proxy costs, measured against next/image, @unpic/react, imgproxy and a plain img.",
  sections: {
    time: "Load Time",
    bytes: "Download Size",
    javascript: "JavaScript",
    cpu: "Proxy CPU",
    method: sections.method,
  },
  wide: true,
});

export default Comparison;
