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
          micro-image downloaded fewer bytes than next/image in every test on this page. On a
          laptop, micro-image fetched 15 KB for a 240px thumbnail where next/image fetched 665 KB,
          because micro-image picks a file about as wide as the image and next/image, with
          sizes=&quot;100vw&quot;, picks one as wide as the screen. micro-image pays for that saving
          in three places. Without a written sizes, its first image starts only after JavaScript
          runs, which puts it 47–90 ms behind next/image on a phone. Its files score lower than
          next/image&apos;s AVIF in 39 of 46 quality tests, because it encodes at a lower quality
          setting. Its proxy uses more CPU and more than twice the memory of imgproxy for the same
          transforms.
        </p>
        <p>
          These results come from one 5272px photo in four layouts on three screens, plus 10 images
          for the quality tests. They were measured on main at commit 26592ad on 2026-12-23, which
          is newer than the 0.0.3 release on npm. The runs pass src, width and height by hand; the
          build plugin is in the repository but not published, and it was not measured.
        </p>
      </div>

      <Section title="Bytes: micro-image downloads the least in every layout">
        <p>
          micro-image downloads less than next/image, a hand-written sizes and @unpic/react in every
          cell of the three tables below. In a slot narrower than the screen, the saving comes from
          width: micro-image fetches a file about as wide as the slot. At full width, where every
          option fetches about 1900px, it comes from micro-image&apos;s AVIF settings.
        </p>
        <p>Kilobytes downloaded for the first, eager image. All rows use the same source photo.</p>
        <ul className="list-disc pl-6 flex flex-col gap-1">
          <li>
            micro-image gets AVIF at quality 50, effort 3, with half-resolution colour (4:2:0). Its
            proxy picks the format from the browser&apos;s Accept header. The &quot;sizes
            written&quot; row passes a sizes that matches the box.
          </li>
          <li>
            micro-image on imgproxy is the same component with provider=&quot;imgproxy&quot;,
            against imgproxy 4.0.26 set to the same quality per format and the same AVIF effort,
            with IMGPROXY_AUTO_AVIF and IMGPROXY_AUTO_WEBP on. The provider leaves the format out of
            the URL, so imgproxy also picks AVIF from the Accept header.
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
            ["micro-image", ...kb(117, 24, 19, 5)],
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
            ["micro-image", ...kb(117, 84, 66, 15)],
            ["micro-image, sizes written", ...kb(117, 84, 58, 11)],
            ["micro-image on imgproxy", ...kb(115, 84, 67, 15)],
            ["next/image, WebP", ...kb(665, 665, 665, 665)],
            ["next/image, AVIF", ...kb(559, 559, 559, 559)],
            ["Hand-written sizes", ...kb(665, 175, 175, 25)],
            ["@unpic/react", ...kb(665, 175, 175, 25)],
          ]}
        />
        <p className="font-medium">Phone, 375×812 at DPR 3</p>
        <Table
          head={["", ...layouts]}
          rows={[
            ["micro-image", ...kb(51, 51, 15, 30)],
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
          micro-image&apos;s file scores 64.4 on SSIMULACRA2 and next/image&apos;s scores 64.5.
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
              "120.1 KB (0.80×)",
              "174.7 KB at 63.3",
              "113.8 KB (0.65×)",
            ],
            ["1200w", "65.1 KB at 66.7", "53.4 KB (0.82×)", "75.0 KB at 64.9", "49.2 KB (0.66×)"],
            ["828w", "33.7 KB at 69.2", "29.2 KB (0.87×)", "38.1 KB at 66.5", "25.6 KB (0.67×)"],
            ["640w", "22.0 KB at 70.8", "19.9 KB (0.90×)", "24.8 KB at 67.9", "17.3 KB (0.70×)"],
            ["256w", "5.5 KB at 76.0", "5.2 KB (0.96×)", "5.7 KB at 73.3", "4.4 KB (0.78×)"],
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
            ["1920w", "149.2 KB", "64.5", "68.5", "174.7 KB", "63.3", "71.4"],
            ["1200w", "65.1 KB", "66.7", "70.7", "75.0 KB", "64.9", "73.3"],
            ["828w", "33.7 KB", "69.2", "71.9", "38.1 KB", "66.5", "74.2"],
            ["640w", "22.0 KB", "70.8", "73.0", "24.8 KB", "67.9", "75.0"],
            ["256w", "5.5 KB", "76.0", "77.5", "5.7 KB", "73.3", "77.8"],
          ]}
        />
        <p>
          On most other images, micro-image&apos;s lead over next/image&apos;s AVIF disappears.
          Across 10 images at widths from 256px to 1920px (46 cases), micro-image needs 0.97× the
          bytes of next/image&apos;s AVIF at the same score, at the median, or scores 0.5 points
          higher at the same size. Against next/image&apos;s WebP, micro-image needs 0.74× the
          bytes, or scores 6.4 points higher. As shipped, micro-image&apos;s files score lower than
          next/image&apos;s AVIF in 39 of the 46 cases, because micro-image encodes at quality 50
          with half-resolution colour and next/image at quality 55 with full-resolution colour.
        </p>
        <p>
          On text, micro-image loses to next/image. micro-image stores colour at half resolution,
          and that blurs the coloured edges of small letters. On a diagram with text, micro-image
          needs 1.79× the bytes of next/image&apos;s AVIF to reach the same score at 1200px, and at
          640px, 828px and 1920px it never reaches next/image&apos;s score, even at quality 100. On
          a light UI screenshot, micro-image needs 1.26× the bytes at 1920px, or scores 3.3 points
          lower at the same size.
        </p>
        <p>
          On the laptop at full width, part of micro-image&apos;s saving is a smaller image.
          micro-image&apos;s widths stop at 1900px, so it delivers 74% of the 2560px the box needs,
          where next/image fetches 3840px, 150% of it. Everywhere else, without a written sizes,
          micro-image picks a width at most 25% wider than the box.
        </p>
        <p>
          On the phone, micro-image fetches a 600px file for the grid cell, where @unpic/react
          fetches 1200px, 2.4× the width the cell needs. Below 768px, @unpic/react falls back to
          sizes=&quot;100vw&quot;. On desktop it fetches the same widths as the hand-written sizes,
          and micro-image still downloads less because it gets AVIF.
        </p>
        <p>
          On imgproxy, micro-image downloads within 2 KB of what it downloads from its own proxy in
          every cell, because both servers send AVIF at the same quality and effort.
        </p>
        <p>
          Below the fold, six lazy images in a grid cost micro-image 66 KB on desktop, and 67 KB on
          imgproxy. next/image with sizes=&quot;100vw&quot; downloads 1,051 KB for the same grid as
          WebP and 898 KB as AVIF. A plain img with sizes=&quot;auto&quot; downloads 151 KB, and
          @unpic/react given the cell&apos;s width downloads 152 KB. micro-image uses
          sizes=&quot;auto&quot; for lazy images too, so its saving there comes from AVIF and from a
          width closer to the cell.
        </p>
      </Section>

      <Section title="Time: micro-image is first with a written sizes, and behind on phones without one">
        <p>Milliseconds from the document request until the eager image finished downloading.</p>
        <p className="font-medium">Desktop, 1920×1080 at DPR 1</p>
        <Table
          head={["", ...layouts]}
          rows={[
            ["micro-image", ...ms(396, 324, 321, 308)],
            ["micro-image, sizes written", ...ms(300, 173, 157, 109)],
            ["micro-image on imgproxy", ...ms(1071, 562, 528, 435)],
            ["next/image, WebP", ...ms(346, 347, 347, 346)],
            ["next/image, AVIF", ...ms(327, 327, 325, 327)],
            ["Hand-written sizes", ...ms(346, 213, 179, 118)],
            ["@unpic/react", ...ms(348, 208, 173, 112)],
          ]}
        />
        <p className="font-medium">Laptop, 1280×800 at DPR 2</p>
        <Table
          head={["", ...layouts]}
          rows={[
            ["micro-image", ...ms(394, 370, 353, 316)],
            ["micro-image, sizes written", ...ms(300, 275, 247, 131)],
            ["micro-image on imgproxy", ...ms(1074, 920, 818, 497)],
            ["next/image, WebP", ...ms(737, 738, 737, 736)],
            ["next/image, AVIF", ...ms(655, 654, 656, 651)],
            ["Hand-written sizes", ...ms(739, 347, 347, 180)],
            ["@unpic/react", ...ms(734, 346, 348, 172)],
          ]}
        />
        <p className="font-medium">Phone, 375×812 at DPR 3</p>
        <Table
          head={["", ...layouts]}
          rows={[
            ["micro-image", ...ms(348, 345, 316, 328)],
            ["micro-image, sizes written", ...ms(236, 226, 136, 177)],
            ["micro-image on imgproxy", ...ms(710, 706, 499, 602)],
            ["next/image, WebP", ...ms(267, 269, 269, 269)],
            ["next/image, AVIF", ...ms(258, 260, 260, 261)],
            ["Hand-written sizes", ...ms(268, 256, 185, 201)],
            ["@unpic/react", ...ms(269, 269, 268, 196)],
          ]}
        />
        <p>
          With a written sizes, micro-image&apos;s eager image finishes first in every cell, on all
          five screens measured. Its srcset and sizes are in the server HTML, so the browser starts
          the request while it parses the page. The lead is smallest for the desktop thumbnail, 3 ms
          ahead of @unpic/react.
        </p>
        <p>
          Without a written sizes, micro-image&apos;s eager image has no srcset in the server HTML.
          The component waits for hydration, measures the box, then sets srcset, so the request
          starts after JavaScript runs. On a phone that puts micro-image 47–81 ms behind next/image
          with WebP and 56–90 ms behind next/image with AVIF. On desktop micro-image is behind only
          at full width, by 50 ms against WebP and 69 ms against AVIF; in the column, the grid and
          the thumbnail it finishes 3–38 ms ahead of both.
        </p>
        <p>
          On the laptop, micro-image finishes in 316–394 ms in every layout, against 651–738 ms for
          next/image, which downloads 559–665 KB there. micro-image is faster even in the full-width
          cell where its file is too small.
        </p>
        <p>
          On imgproxy, micro-image is the slowest row in every cell on desktop (435–1,071 ms) and on
          the phone (499–710 ms). On the laptop, next/image is slower only for the thumbnail.
          Open-source imgproxy keeps no result cache, so every load waits for a fresh AVIF encode of
          the 5272px source. A CDN in front of imgproxy would cache those results; this benchmark
          had none.
        </p>
      </Section>

      <Section title="JavaScript: micro-image adds 1.8 KB gzip">
        <p>
          micro-image&apos;s component adds 1.8 KB of JavaScript after gzip, against 6.5 KB for
          next/image and 7.8 KB for @unpic/react. Each package was bundled with rolldown 1.2.1 from
          a one-image app, minified, with React left out.
        </p>
        <Table
          head={["Package", "Minified", "gzip", "brotli"]}
          rows={[
            ["@micro-image/image (main, 26592ad)", "3.7 KB", "1.8 KB", "1.6 KB"],
            ["next/image (Next.js 16.2.12)", "17.9 KB", "6.5 KB", "5.8 KB"],
            ["@unpic/react 1.0.2", "23.9 KB", "7.8 KB", "7.1 KB"],
          ]}
        />
        <p>
          The next/image number includes Next.js modules, such as its head manager, that a Next app
          may already load. Most of @unpic/react is URL code for every CDN it supports, which it
          bundles so it can detect the CDN from the image URL. Its Next.js entry, which the browser
          tables use, is 9.1 KB gzip because it also bundles next/image.
        </p>
      </Section>

      <Section title="Proxy CPU: micro-image's proxy uses more than imgproxy, except on PNG">
        <p>
          micro-image&apos;s proxy uses more CPU per cold transform than imgproxy 4.0.26 on every
          format except PNG, where the two tie. The gap is widest on JPEG thumbnails, at 2.2×
          imgproxy&apos;s CPU, and AVIF thumbnails cost micro-image 1.6× as much.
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
            ["1600px JPEG → 400w JPEG", "11.3 ms", "5.1 ms", "9,032 B", "9,666 B"],
            ["1600px JPEG → 400w WebP", "15.0 ms", "11.9 ms", "5,774 B", "5,956 B"],
            ["1600px JPEG → 400w AVIF", "42.3 ms", "27.0 ms", "4,141 B", "4,358 B"],
            ["800px PNG → 400w PNG", "19.6 ms", "19.6 ms", "178,440 B", "178,632 B"],
            ["5272px photo → 1200w JPEG", "208 ms", "157 ms", "92,711 B", "114,687 B"],
            ["5272px photo → 1200w WebP", "236 ms", "221 ms", "76,760 B", "72,910 B"],
          ]}
        />
        <p>
          Both servers ran on the same three cores, with 3 requests in flight; each number is the
          median of 3 rounds. imgproxy was set to micro-image&apos;s quality for each format and the
          same AVIF effort, and micro-image ran with VIPS_CONCURRENCY=1, as it does in production.
        </p>
        <p>
          micro-image encodes JPEG with mozjpeg, which costs 2.2× imgproxy&apos;s CPU for a 7%
          smaller thumbnail and 1.3× for a 19% smaller photo. micro-image&apos;s AVIF thumbnail is
          5% smaller than imgproxy&apos;s and costs 1.6× the CPU. Most of that AVIF cost is how
          sharp&apos;s bundled libaom is compiled: in docs/research/2026-12-23-encoder-cpu, a
          libvips rebuilt with -O3 and libaom&apos;s main branch used 3.1× less AVIF CPU at the same
          quality. That build is not deployed, so these numbers do not include it. Peak resident
          memory was about 1,000 MB for micro-image&apos;s proxy and 400 MB for imgproxy.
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
            Machine: one Intel i9-13900KS running Docker on WSL2 (Linux 6.18), Node 24.24.0, sharp
            0.35.3 with libvips 8.18.3, on 2026-12-23. The app code is main at commit 26592ad.
          </li>
          <li>
            Browser numbers: Chromium 141 (Playwright 1.56.1), in a container pinned to 16 hardware
            threads, with micro-image&apos;s proxy on VIPS_CONCURRENCY=1. Median of 3 loads after a
            warm-up, throttled to 10 Mbps and 40 ms latency. All rows share one proxy and one source
            photo. The next/image AVIF row is the same page built with images.formats set in
            next.config.js. The imgproxy row needs an imgproxy running beside the benchmark: set
            BENCH_IMGPROXY_URL and add shipped-imgproxy to BENCH_STRATEGIES.
          </li>
          <li>
            Proxy numbers: each server on three physical cores with their second hardware threads
            idle, a loopback origin and a Go load generator on a fourth core. The origin adds a
            unique comment to every JPEG or PNG it serves, so each request has new source bytes and
            neither server can answer from a cache. A unique URL alone is not enough, because
            micro-image&apos;s proxy names its outputs by the source&apos;s content.
          </li>
          <li>
            Quality numbers: 10 images at widths from 256px to 1920px, each encoded with each
            tool&apos;s own sharp (micro-image&apos;s on one libvips thread) and through
            next/image&apos;s own optimizer, then scored with SSIMULACRA2 (ssimulacra2_rs 0.5.2)
            against a lossless resize. micro-image is swept from quality 30 to 80, and to 100 on the
            two text images, and its bytes are interpolated at next/image&apos;s score.
          </li>
          <li>
            The browser benchmark is in the repository: npm run build, then npm run benchmark -w
            @micro-image/docs. The proxy and quality harnesses are not in the repository yet.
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
