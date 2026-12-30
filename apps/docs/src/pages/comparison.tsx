import React from "react";
import type { PageConfig } from "next";

// static tables and text: nothing to hydrate, so ship no JavaScript
export const config: PageConfig = { unstable_runtimeJS: false };

type Row = readonly React.ReactNode[];

// Every column after the first gets a left rule, so side-by-side comparisons read as columns.
const cellClass = (i: number) =>
  i === 0 ? "py-2 pr-4" : "py-2 px-3 border-l border-mauve-4 dark:border-mauvedark-4";

function Table({ head, rows }: { head: Row; rows: readonly Row[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-left tabular-nums border-collapse">
        <thead>
          <tr className="border-b border-mauve-6 dark:border-mauvedark-6">
            {head.map((cell, i) => (
              <th key={i} scope="col" className={`${cellClass(i)} font-semibold align-bottom`}>
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r} className="border-b border-mauve-4 dark:border-mauvedark-4">
              {row.map((cell, c) =>
                c === 0 ? (
                  <th key={c} scope="row" className={`${cellClass(c)} font-medium align-top`}>
                    {cell}
                  </th>
                ) : (
                  <td key={c} className={`${cellClass(c)} align-top whitespace-nowrap`}>
                    {cell}
                  </td>
                )
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Section({ title, children }: React.PropsWithChildren<{ title: string }>) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-bold">{title}</h2>
      {children}
    </section>
  );
}

const layouts = ["Full width", "768px column", "Grid cell", "240px thumbnail"];

const kb = (...values: number[]) => values.map((n) => `${n.toLocaleString("en-US")} KB`);
const ms = (...values: number[]) => values.map((n) => `${n.toLocaleString("en-US")} ms`);

export default function Comparison() {
  return (
    <>
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl font-bold">Comparison</h1>
        <p>
          micro-image downloaded fewer bytes than next/image in every test on this page, and its
          first image finished loading sooner. With a written sizes, a 240px thumbnail on a laptop
          took 11 KB, where next/image with sizes=&quot;100vw&quot; fetched 665 KB, a file as wide
          as the screen. On the server, micro-image&apos;s proxy makes a whole srcset of one photo
          with 31–42% of imgproxy&apos;s CPU. micro-image pays for that in three places. Without a
          written sizes, its first image downloads a file for the full window: 117 KB instead of 5
          KB for that thumbnail on a desktop. Its files score lower than next/image&apos;s AVIF in
          40 of 46 quality tests, because it encodes at a lower quality setting. Its proxy uses 1.7×
          the memory of imgproxy, and more CPU to turn an ordinary JPEG into a single JPEG or WebP.
        </p>
        <p>
          These results come from one 5272px photo in four layouts on three screens, plus 10 images
          for the quality tests. Bytes, times and quality were measured on main at commit e09a91a on
          2026-12-24, with the Rust proxy in the container that ships it. The rows without a written
          sizes were measured again on 2026-12-28, with the component that is now in 0.0.7. The
          proxy&apos;s CPU and memory were measured on 2026-12-27 at commit 6d40af1, whose container
          makes the same files with faster image libraries. The runs pass src, width and height by
          hand; the build plugins were not measured.
        </p>
      </div>

      <Section title="Bytes: micro-image downloads the least when sizes is written">
        <p>
          With a written sizes, micro-image downloads less than next/image, a hand-written sizes and
          @unpic/react in every cell of the three tables below. Without one, it still downloads less
          than next/image in every cell, but its file is as wide as the window, so in a narrow slot
          it can download more than the other two. In a slot narrower than the screen, the saving
          comes from width: with a written sizes, micro-image fetches a file about as wide as the
          slot. At full width, where every option fetches about 1900px, it comes from
          micro-image&apos;s AVIF settings.
        </p>
        <p>Kilobytes downloaded for the first, eager image. All rows use the same source photo.</p>
        <ul className="list-disc pl-6 flex flex-col gap-1">
          <li>
            micro-image gets AVIF at quality 50, effort 3, with half-resolution colour (4:2:0),
            because the source JPEG stores its colour that way. Its proxy picks the format from the
            browser&apos;s Accept header. The &quot;sizes written&quot; row passes a sizes that
            matches the box. The other row passes none, so the server&apos;s HTML says the image is
            as wide as the window.
          </li>
          <li>
            micro-image on imgproxy is the same component with provider=&quot;imgproxy&quot;,
            against imgproxy 4.0.26 set to the same quality per format and the same AVIF effort,
            with IMGPROXY_AUTO_AVIF and IMGPROXY_AUTO_WEBP on. The provider leaves the format out of
            the URL, so imgproxy also picks AVIF from the Accept header. This row is from
            2026-12-24, when an image without a written sizes still waited for JavaScript to measure
            its box, and then fetched a file for that box.
          </li>
          <li>
            next/image uses sizes=&quot;100vw&quot;, its usual value when the layout is unknown. Its
            WebP row uses the default formats, at quality 75. Its AVIF row sets images.formats to
            AVIF then WebP; Next.js then encodes AVIF at quality 55, effort 3, with full-resolution
            colour (4:4:4).
          </li>
          <li>
            The hand-written row is a plain img with a sizes that matches the box, WebP at quality
            75.
          </li>
          <li>
            @unpic/react uses its Next.js entry, which sends images through Next.js&apos;s
            optimizer, so it gets WebP at quality 75 like next/image. It is given the box&apos;s
            widest CSS width (768px, 632px, 240px) with its constrained layout, and its fullWidth
            layout at full width. It derives sizes from that width.
          </li>
        </ul>
        <p className="font-medium">Desktop, 1920×1080 at DPR 1</p>
        <Table
          head={["", ...layouts]}
          rows={[
            ["micro-image", ...kb(117, 117, 117, 117)],
            ["micro-image, sizes written", ...kb(117, 24, 19, 5)],
            ["micro-image on imgproxy", ...kb(115, 24, 20, 5)],
            ["next/image, WebP", ...kb(175, 175, 175, 175)],
            ["next/image, AVIF", ...kb(150, 150, 150, 150)],
            ["Hand-written sizes", ...kb(175, 38, 25, 6)],
            ["@unpic/react", ...kb(175, 39, 25, 6)],
          ]}
        />
        <p className="font-medium">Laptop, 1280×800 at DPR 2</p>
        <Table
          head={["", ...layouts]}
          rows={[
            ["micro-image", ...kb(117, 117, 117, 117)],
            ["micro-image, sizes written", ...kb(117, 84, 58, 11)],
            ["micro-image on imgproxy", ...kb(115, 84, 67, 15)],
            ["next/image, WebP", ...kb(665, 665, 665, 665)],
            ["next/image, AVIF", ...kb(559, 559, 559, 559)],
            ["Hand-written sizes", ...kb(664, 175, 175, 25)],
            ["@unpic/react", ...kb(665, 175, 175, 25)],
          ]}
        />
        <p className="font-medium">Phone, 375×812 at DPR 3</p>
        <Table
          head={["", ...layouts]}
          rows={[
            ["micro-image", ...kb(51, 51, 51, 51)],
            ["micro-image, sizes written", ...kb(51, 43, 11, 24)],
            ["micro-image on imgproxy", ...kb(49, 49, 15, 30)],
            ["next/image, WebP", ...kb(75, 75, 75, 75)],
            ["next/image, AVIF", ...kb(66, 66, 66, 66)],
            ["Hand-written sizes", ...kb(75, 63, 25, 33)],
            ["@unpic/react", ...kb(75, 75, 75, 33)],
          ]}
        />
        <p>
          At full width on desktop, micro-image and next/image with AVIF both fetch about 1900px, so
          micro-image&apos;s 117 KB against next/image&apos;s 150 KB comes from the encoder
          settings. On this photo micro-image gives up no quality for it: at 1920px wide,
          micro-image&apos;s file and next/image&apos;s both score 64.5 on SSIMULACRA2.
        </p>
        <p>
          The two tables below compare micro-image&apos;s AVIF with next/image&apos;s files on the
          same photo, first at equal quality and then at equal size. SSIMULACRA2 scores run from 0
          to 100, and a higher score is closer to the original.
        </p>
        <p className="font-medium">
          Same SSIMULACRA2 score: bytes micro-image needs to match next/image (lower is better)
        </p>
        <Table
          head={[
            "Width",
            "next/image AVIF",
            "micro-image AVIF",
            "next/image WebP",
            "micro-image AVIF",
          ]}
          rows={[
            [
              "1920w",
              "149.2 KB at 64.5",
              "119.7 KB (0.80×)",
              "174.7 KB at 63.3",
              "113.6 KB (0.65×)",
            ],
            ["1200w", "65.1 KB at 66.7", "53.4 KB (0.82×)", "75.0 KB at 64.9", "49.0 KB (0.65×)"],
            ["828w", "33.7 KB at 69.2", "29.3 KB (0.87×)", "38.1 KB at 66.5", "25.7 KB (0.67×)"],
            ["640w", "22.0 KB at 70.8", "19.8 KB (0.90×)", "24.8 KB at 67.9", "17.4 KB (0.70×)"],
            ["256w", "5.5 KB at 76.0", "5.2 KB (0.95×)", "5.7 KB at 73.3", "4.4 KB (0.78×)"],
          ]}
        />
        <p className="font-medium">
          Same bytes: SSIMULACRA2 score micro-image reaches at next/image&apos;s size (higher is
          better)
        </p>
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
        <p>
          On other images, micro-image&apos;s lead over next/image&apos;s AVIF is smaller. Across 10
          images at widths from 256px to 1920px (46 cases), micro-image needs 0.93× the bytes of
          next/image&apos;s AVIF at the same score, at the median, or scores 1.3 points higher at
          the same size. Against next/image&apos;s WebP, micro-image needs 0.72× the bytes, or
          scores 7.3 points higher. As shipped, micro-image&apos;s files score lower than
          next/image&apos;s AVIF in 40 of the 46 cases, by 3.2 points at the median, because
          micro-image encodes at quality 49 or 50 and next/image at quality 55. They are also 19%
          smaller at the median.
        </p>
        <p>
          On text, micro-image now roughly ties next/image. Half-resolution colour blurs the
          coloured edges of small letters, so micro-image uses it only when the source is a JPEG
          that already stores colour that way. PNG screenshots and diagrams get full-resolution
          colour (4:4:4) at quality 49. On a diagram with text, micro-image needs 1.02× the bytes of
          next/image&apos;s AVIF at 1200px and 0.74× at 1920px. micro-image&apos;s worst case of the
          46 is a light UI screenshot, where it needs 1.06× the bytes at 1200px and 1920px.
        </p>
        <p>
          On the laptop at full width, part of micro-image&apos;s saving is a smaller image.
          micro-image&apos;s widths stop at 1900px, so it delivers 74% of the 2560px the box needs,
          where next/image fetches 3840px, 150% of it. Everywhere else, with a written sizes,
          micro-image picks a width at most 25% wider than the box. Without one, the 240px thumbnail
          gets a 1900px file on the desktop and the laptop.
        </p>
        <p>
          On the phone, with a written sizes, micro-image fetches a 500px file for the grid cell,
          where @unpic/react fetches 1200px, 2.4× the width the cell needs. Below 768px,
          @unpic/react falls back to sizes=&quot;100vw&quot;. On desktop it fetches the same widths
          as the hand-written sizes, and micro-image with a written sizes still downloads less
          because it gets AVIF.
        </p>
        <p>
          On imgproxy, micro-image downloads within 2 KB of what it downloads from its own proxy at
          the same width, because both servers send AVIF at the same quality and effort.
        </p>
        <p>
          Below the fold, six lazy images in a grid cost micro-image 65 KB on desktop, and 67 KB on
          imgproxy. next/image with sizes=&quot;100vw&quot; downloads 1,051 KB for the same grid as
          WebP and 898 KB as AVIF. A plain img with sizes=&quot;auto&quot; downloads 150 KB, and
          @unpic/react given the cell&apos;s width downloads 152 KB. micro-image uses
          sizes=&quot;auto&quot; for lazy images too, so its saving there comes from AVIF and from a
          width closer to the cell.
        </p>
      </Section>

      <Section title="Time: micro-image finishes before next/image, and before every row when sizes is written">
        <p>Milliseconds from the document request until the eager image finished downloading.</p>
        <p className="font-medium">Desktop, 1920×1080 at DPR 1</p>
        <Table
          head={["", ...layouts]}
          rows={[
            ["micro-image", ...ms(300, 301, 300, 301)],
            ["micro-image, sizes written", ...ms(301, 174, 155, 108)],
            ["micro-image on imgproxy", ...ms(1079, 557, 530, 438)],
            ["next/image, WebP", ...ms(348, 347, 346, 345)],
            ["next/image, AVIF", ...ms(326, 326, 326, 328)],
            ["Hand-written sizes", ...ms(345, 216, 180, 119)],
            ["@unpic/react", ...ms(348, 209, 171, 113)],
          ]}
        />
        <p className="font-medium">Laptop, 1280×800 at DPR 2</p>
        <Table
          head={["", ...layouts]}
          rows={[
            ["micro-image", ...ms(300, 300, 299, 300)],
            ["micro-image, sizes written", ...ms(300, 274, 246, 132)],
            ["micro-image on imgproxy", ...ms(1092, 916, 823, 501)],
            ["next/image, WebP", ...ms(735, 736, 739, 741)],
            ["next/image, AVIF", ...ms(651, 650, 650, 652)],
            ["Hand-written sizes", ...ms(733, 347, 345, 181)],
            ["@unpic/react", ...ms(739, 345, 346, 170)],
          ]}
        />
        <p className="font-medium">Phone, 375×812 at DPR 3</p>
        <Table
          head={["", ...layouts]}
          rows={[
            ["micro-image", ...ms(236, 236, 236, 236)],
            ["micro-image, sizes written", ...ms(237, 225, 135, 176)],
            ["micro-image on imgproxy", ...ms(711, 700, 501, 596)],
            ["next/image, WebP", ...ms(268, 269, 269, 268)],
            ["next/image, AVIF", ...ms(260, 260, 258, 260)],
            ["Hand-written sizes", ...ms(269, 255, 184, 203)],
            ["@unpic/react", ...ms(269, 268, 268, 195)],
          ]}
        />
        <p>
          With a written sizes, micro-image&apos;s eager image finishes first in every cell, on all
          five screens measured. Its srcset and sizes are in the server HTML, so the browser starts
          the request while it parses the page. The lead is smallest for the thumbnail at DPR 1: 5
          ms ahead of @unpic/react at 1920px and 2 ms at 1280px.
        </p>
        <p>
          Without a written sizes, micro-image finishes 22–441 ms before next/image, WebP or AVIF,
          in every cell. The request starts just as early, but the file is as wide as the window. In
          a narrow slot that costs time against the rows that know the box: for the thumbnail on the
          desktop, micro-image finishes 182 ms after the hand-written sizes and 188 ms after
          @unpic/react.
        </p>
        <p>
          On the laptop, micro-image without a written sizes finishes in 299–300 ms in every layout,
          against 650–741 ms for next/image, which downloads 559–665 KB there. micro-image is faster
          even in the full-width cell where its file is too small.
        </p>
        <p>
          On imgproxy, micro-image is the slowest row in every cell on desktop (438–1,079 ms) and on
          the phone (501–711 ms). On the laptop, next/image is slower only for the thumbnail. The
          imgproxy times still include the wait for JavaScript, about 100 ms at full width.
          Open-source imgproxy keeps no result cache, so every load waits for a fresh AVIF encode of
          the 5272px source. A CDN in front of imgproxy would cache those results; this benchmark
          had none.
        </p>
      </Section>

      <Section title="JavaScript: micro-image adds 2.2 KB gzip">
        <p>
          micro-image&apos;s component adds 2.2 KB of JavaScript after gzip, against 6.5 KB for
          next/image and 7.8 KB for @unpic/react. Each package was bundled with rolldown 1.2.1 from
          a one-image app, minified, with React left out.
        </p>
        <Table
          head={["Package", "Minified", "gzip", "brotli"]}
          rows={[
            ["@micro-image/image 0.0.7", "4.7 KB", "2.2 KB", "2.0 KB"],
            ["next/image (Next.js 16.2.12)", "17.9 KB", "6.5 KB", "5.8 KB"],
            ["@unpic/react 1.0.2", "24.0 KB", "7.8 KB", "7.1 KB"],
          ]}
        />
        <p>
          The next/image number includes Next.js modules, such as its head manager, that a Next app
          may already load. Most of @unpic/react is URL code for every CDN it supports, which it
          bundles so it can detect the CDN from the image URL. Its Next.js entry, which the browser
          tables use, is 9.1 KB gzip because it also bundles next/image.
        </p>
      </Section>

      <Section title="Proxy CPU: micro-image's proxy makes a whole srcset with 31–42% of imgproxy's">
        <p>
          micro-image&apos;s proxy decodes a photo about three times for a whole srcset, and
          imgproxy 4.0.26 decodes it again for every width. For 19 widths of the 5272px photo, from
          100px to 1900px, micro-image uses 39% of imgproxy&apos;s CPU on AVIF, 42% on WebP and 31%
          on JPEG.
        </p>
        <p className="font-medium">
          All 19 widths of one 5272px photo, CPU per image (lower is better)
        </p>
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
        <p>
          When every request brings a new photo, micro-image has no decoded pixels to reuse. Then
          micro-image uses less CPU than imgproxy in four of the six rows below: 28% less for the
          AVIF, 24% less for the PNG, and 16% and 20% less for the two made from a 5272px photo. It
          uses more for thumbnails of a 1600px JPEG, 1.8× for JPEG and 1.13× for WebP.
        </p>
        <p className="font-medium">
          A new source for every request, CPU per image (lower is better)
        </p>
        <Table
          head={[
            "Transform",
            "micro-image CPU",
            "imgproxy CPU",
            "micro-image size",
            "imgproxy size",
          ]}
          rows={[
            ["1600px JPEG → 400w JPEG", "8.8 ms", "5.0 ms", "9,032 B", "9,666 B"],
            ["1600px JPEG → 400w WebP", "13.5 ms", "11.9 ms", "5,774 B", "5,956 B"],
            ["1600px JPEG → 400w AVIF", "18.9 ms", "26.4 ms", "4,145 B", "4,358 B"],
            ["800px PNG → 400w PNG", "15.0 ms", "19.7 ms", "178,440 B", "178,632 B"],
            ["5272px photo → 1200w JPEG", "131 ms", "156 ms", "92,711 B", "114,687 B"],
            ["5272px photo → 1200w WebP", "176 ms", "220 ms", "76,760 B", "72,910 B"],
          ]}
        />
        <p>
          Across 12 kinds of source image, micro-image&apos;s proxy uses less CPU than next/image in
          all 34 conversions below, and the least of the four servers in 29. imgproxy uses less in
          the other five: an ordinary or P3 photo from JPEG to JPEG or WebP, and a GIF screenshot
          that stays a GIF. ipx also uses less for the ordinary photo from JPEG to JPEG. Sources are
          1600px wide except the camera photo, and every output is 800px wide. @unpic/react only
          writes URLs, so its CPU is that of the server behind it.
        </p>
        <p className="font-medium">To AVIF, CPU per image (lower is better)</p>
        <Table
          head={["Source", "micro-image", "next/image", "ipx", "imgproxy"]}
          rows={[
            ["Camera photo, 5272px JPEG", ...ms(168, 417, 1328, 286)],
            ["Photo, JPEG", ...ms(83, 251, 1183, 146)],
            ["iPhone colours (P3), JPEG", ...ms(89, 272, 1222, 150)],
            ["Print colours (CMYK), JPEG", ...ms(120, 521, 1331, 246)],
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
        <p className="font-medium">To WebP, CPU per image (lower is better)</p>
        <Table
          head={["Source", "micro-image", "next/image", "ipx", "imgproxy"]}
          rows={[
            ["Camera photo, 5272px JPEG", ...ms(129, 216, 207, 178)],
            ["Photo, JPEG", ...ms(40, 44, 42, 37)],
            ["iPhone colours (P3), JPEG", ...ms(45, 61, 61, 41)],
            ["Print colours (CMYK), JPEG", ...ms(68, 162, 154, 78)],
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
        <p className="font-medium">
          In the source&apos;s own format, CPU per image (lower is better)
        </p>
        <Table
          head={["Source", "micro-image", "next/image", "ipx", "imgproxy"]}
          rows={[
            ["Camera photo, 5272px JPEG", ...ms(106, 212, 183, 148)],
            ["Photo, JPEG", ...ms(19, 40, 18, 8)],
            ["iPhone colours (P3), JPEG", ...ms(25, 57, 36, 12)],
            ["Print colours (CMYK), JPEG", ...ms(48, 159, 130, 50)],
            ["Photo, PNG", ...ms(55, 459, 472, 73)],
            ["Screenshot, PNG", ...ms(14, 45, 33, 17)],
            ["Transparent photo, PNG", ...ms(62, 938, 1055, 88)],
            ["16-bit photo, PNG", ...ms(68, 515, 545, 86)],
            ["Photo, still GIF", ...ms(50, 105, 108, 59)],
            ["Screenshot, still GIF", ...ms(28, 53, 45, 26)],
          ]}
        />
        <p>
          The files differ too. next/image encodes AVIF at quality 55 with full-resolution colour,
          and its files are 16–47% larger than micro-image&apos;s. next/image and ipx reduce a PNG
          to 256 colours, which costs them more CPU and makes files 3.3–5.5× smaller. micro-image
          and imgproxy keep every colour.
        </p>
        <p>
          All servers ran on the same three cores, with 3 requests in flight, and each number is the
          median of 5 rounds. imgproxy was set to micro-image&apos;s quality for each format and the
          same AVIF effort, and micro-image ran as its container ships, with one libvips thread per
          image.
        </p>
        <p>
          micro-image encodes JPEG with mozjpeg, which costs 1.8× imgproxy&apos;s CPU for a 7%
          smaller thumbnail. On the 5272px photo the file is 19% smaller and micro-image still uses
          less CPU, because its proxy reads the large source with less CPU. micro-image&apos;s
          container carries its own libvips build, with a newer libaom encoder than sharp&apos;s and
          faster versions of seven image libraries. Only the amd64 container has it; the arm64 one
          carries sharp&apos;s library. Peak resident memory was about 710 MB for micro-image&apos;s
          proxy and 410 MB for imgproxy.
        </p>
        <p>
          On a repeated request, micro-image&apos;s proxy answers from its cache, and it encodes the
          same source bytes once even when they arrive under different URLs. Open-source imgproxy
          has no result cache and transforms again.
        </p>
      </Section>

      <Section title="How this was measured">
        <ul className="list-disc pl-6 flex flex-col gap-1">
          <li>
            Machine: one Intel i9-13900KS running Docker on WSL2 (Linux 6.18), Node 24.24.0.
            micro-image&apos;s proxy is the container built from apps/cache-rust/Dockerfile.
          </li>
          <li>
            Dates: the browser and quality numbers are from 2026-12-24, on main at commit e09a91a.
            The proxy numbers are from 2026-12-27, at commit 6d40af1. Its container made the same
            bytes as the one before it in all 95 conversions compared, so the byte and quality
            numbers still hold. The load times hold too, because that benchmark loads images the
            proxy has cached. The rows for micro-image without a written sizes are from 2026-12-28,
            with the change merged as eee66aa, and average two rounds on the same machine.
            next/image with WebP ran in both of those rounds, and its times were within 9 ms of the
            ones here. The JavaScript sizes are from 2026-12-30.
          </li>
          <li>
            Browser numbers: Chromium 141 (Playwright 1.56.1), in a container pinned to 16 hardware
            threads, with both proxies in containers on the same threads. Median of 3 loads after a
            warm-up, throttled to 10 Mbps and 40 ms latency. All rows share one proxy and one source
            photo. The next/image AVIF row is the same page built with images.formats set in
            next.config.js. The imgproxy row needs an imgproxy running beside the benchmark: set
            BENCH_IMGPROXY_URL and add shipped-imgproxy to BENCH_STRATEGIES.
          </li>
          <li>
            Proxy numbers: each server on three physical cores with their second hardware threads
            idle, a loopback origin and the load generator on a fourth core. The origin adds unique
            bytes to every image it serves, so each request has new source bytes and neither server
            can answer from a cache. A unique URL alone is not enough, because micro-image&apos;s
            proxy names its outputs by the source&apos;s content. In the srcset table, each round of
            19 widths is one new source. The other servers are imgproxy 4.0.26, next/image from
            Next.js 16.2.12, and ipx 4.1.0.
          </li>
          <li>
            Quality numbers: 10 images at widths from 256px to 1920px, requested from
            micro-image&apos;s container and encoded by next/image&apos;s own optimizer, then scored
            with SSIMULACRA2 (ssimulacra2_rs 0.5.2) against a lossless resize. micro-image is swept
            from quality 30 to 100, and its bytes are interpolated at next/image&apos;s score.
          </li>
          <li>
            The browser benchmark is in the repository: npm run build, then npm run benchmark -w
            @micro-image/docs. That starts the Node proxy; set BENCH_PROXY_RUNNING=1 to measure a
            container instead. The proxy scripts are in
            docs/research/2026-12-27-comparison-faster-libraries, and the quality scripts in
            docs/research/2026-12-24-comparison-rust-proxy.
          </li>
        </ul>
      </Section>

      <Section title="Not measured">
        <ul className="list-disc pl-6 flex flex-col gap-1">
          <li>Safari and Firefox. Only Chromium was run.</li>
          <li>The build plugin, and the inline placeholder it adds.</li>
          <li>
            astro:assets in the browser. Like @unpic/react, it derives sizes from the image&apos;s
            width prop.
          </li>
          <li>@unpic/react on a CDN or on ipx; only its Next.js entry was measured.</li>
          <li>micro-image on ipx, and on imgproxy behind a CDN.</li>
          <li>
            Image quality in the browser tables. Those tables compare the settings each tool ships,
            not equal quality. A second metric, butteraugli, rates micro-image less well than
            SSIMULACRA2 does: on the photo at 1920w, micro-image needs 0.93× next/image&apos;s AVIF
            bytes by butteraugli and 0.80× by SSIMULACRA2.
          </li>
          <li>
            Real network latency to an origin. Both benchmarks fetch the source over loopback.
          </li>
          <li>
            Cloudinary and imgix. Without an account, the numbers would come from their own pages.
          </li>
        </ul>
      </Section>
    </>
  );
}
