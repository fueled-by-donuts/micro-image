import type { PageWithLayout } from "./_app";
import CodeBlock from "../components/code-block.component";
import { A, Code, H2, List, P, PageHeader, Table } from "../components/prose.component";
import UrlFigure from "../figures/url-figure";
import docsLayout, { type Sections } from "../layouts/docs";
import { repositoryUrl } from "../layouts/nav";

const sections = {
  parameters: "Parameters",
  answer: "Response",
  settings: "Settings",
  production: "Before You Put It Online",
} satisfies Sections;

const Proxy: PageWithLayout = () => (
  <>
    <PageHeader title="The Proxy">
      <p>
        The micro-image proxy resizes images by URL. Give it an image's URL and a width, and it
        returns the resized image. The micro-image component writes these URLs for you.
      </p>
    </PageHeader>
    <UrlFigure />

    <H2 id="parameters">{sections.parameters}</H2>
    <Table
      wrap
      head={["Name", "Value", "What it does"]}
      rows={[
        ["`image`", "a full URL", "The original, encoded with `encodeURIComponent`. Required."],
        [
          "`width`",
          "1 to 4096",
          "The width of the result in pixels. The height keeps the proportions. The proxy never enlarges an image.",
        ],
        [
          "`quality`",
          "1 to 100",
          "The default is 50 for AVIF and 75 for WebP and JPEG. It has no effect on PNG and GIF.",
        ],
        [
          "`format`",
          "`avif`, `webp`, `jpeg`, `png`, `gif` or `original`",
          "The format of the result. By default, the proxy picks one from the browser's `Accept` header.",
        ],
        ["`blur`", "1 to 50", "The radius of a blur."],
        [
          "`meta`",
          "`1`",
          "Returns the original's width, height and a tiny placeholder as JSON, instead of an image. Works for JPEG, PNG, WebP and GIF.",
        ],
      ]}
    />
    <P>
      The proxy lowers a width, quality or blur that is over its limit. For an unknown format, it
      returns a 400 error that lists the supported ones.
    </P>

    <H2 id="answer">{sections.answer}</H2>
    <CodeBlock title="One request, as Chrome sends it" language="http">
      {`GET /cache?image=https%3A%2F%2Fexample.com%2Ftowers.jpg&width=800 HTTP/1.1
Accept: image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8

HTTP/1.1 200 OK
Content-Type: image/avif
Content-Length: 24100
Vary: Accept
Cache-Control: public, max-age=2592000, stale-while-revalidate=60, stale-if-error=43200, immutable`}
    </CodeBlock>
    <P>
      Browsers and CDNs can keep a file for 30 days. If you replace a photo, give the new one a
      different URL. The format depends on the browser, so a CDN in front of the proxy has to
      include the <Code>Accept</Code> header in its cache key.
    </P>
    <P>
      The proxy resizes JPEG, PNG, WebP and still GIF images. It sends animated images unchanged,
      because it would only keep their first frame. It also sends every other format unchanged,
      including SVG and any file whose site sends no <Code>Content-Type</Code>.
    </P>
    <P>
      If the proxy can’t convert an image, it sends the original and lets browsers and CDNs keep it
      for one minute. The next request after that downloads the image and tries again.
    </P>

    <H2 id="settings">{sections.settings}</H2>
    <P>All settings are environment variables, and all but the first are optional.</P>
    <Table
      wrap
      head={["Name", "Default", "What it does"]}
      rows={[
        [
          "`ALLOWED_IMAGE_ORIGINS`",
          "`TRUSTED_ORIGINS`",
          "The sites the proxy can download images from, separated by commas. The container doesn't start without this setting or the next one. `*` lets anyone resize any public image.",
        ],
        [
          "`TRUSTED_ORIGINS`",
          "none",
          "The sites the proxy can reach on a private address, such as your dev server.",
        ],
        [
          "`CACHE_DIR`",
          "off",
          "The folder for resized images. In the container, use `/cache` and mount a volume there.",
        ],
        [
          "`CACHE_DISK_MAX_BYTES`",
          "1 GB",
          "The most disk space to use in that folder. Files are also dropped after 30 days.",
        ],
        ["`CACHE_MAX_BYTES`", "256 MB", "Memory for resized images."],
        ["`SOURCE_CACHE_MAX_BYTES`", "64 MB", "Memory for original images."],
        [
          "`DECODED_CACHE_MAX_BYTES`",
          "64 MB",
          "Memory for decoded images, which the proxy reuses to make other widths. `0` turns it off.",
        ],
        ["`UPSTREAM_MAX_BYTES`", "32 MB", "The largest original the proxy downloads."],
        [
          "`MAX_HELD_PIXELS`",
          "50000000",
          "The most pixels in a WebP, GIF, progressive JPEG or interlaced PNG. The proxy sends a larger one unchanged, because resizing it takes too much memory.",
        ],
        [
          "`MISS_CONCURRENCY`",
          "32",
          "How many new images the proxy works on at once. Lower it if your server is short on memory.",
        ],
        [
          "`UPSTREAM_TIMEOUT_MS`",
          "10000",
          "How long the proxy waits for an original, in milliseconds.",
        ],
        [
          "`VIPS_CONCURRENCY`",
          "1",
          "Threads per image. If your server has spare cores, a higher number returns new images sooner.",
        ],
        ["`PORT`", "4000", "The port the proxy listens on."],
      ]}
    />

    <H2 id="production">{sections.production}</H2>
    <List>
      <li>
        Set <Code>ALLOWED_IMAGE_ORIGINS</Code> to your own sites. With <Code>*</Code>, anyone can
        use your proxy to resize images.
      </li>
      <li>
        Put a reverse proxy or a CDN in front that limits how many requests one visitor can make.
        The proxy has no limit of its own.
      </li>
      <li>
        Give the container about 800 MB of memory, or lower the three memory settings. With the
        defaults and four images at once, the proxy used up to 775 MB.
      </li>
      <li>
        Use <Code>GET /</Code> as the health check. It returns 200 when the proxy is ready.
      </li>
      <li>Put a CDN in front of the proxy if your visitors are far from your server.</li>
    </List>
    <P>
      <A href="/how-it-works#proxy">How It Works</A> shows what the proxy caches. The source code
      and its benchmarks are in{" "}
      <A href={`${repositoryUrl}/tree/main/apps/cache-rust`}>apps/cache-rust</A>.
    </P>
  </>
);

Proxy.getLayout = docsLayout({
  title: "Self-Hosted Image Proxy: URL and Settings",
  description:
    "The URL, answers and settings of micro-image's image proxy, with a live URL to change.",
  sections,
  wide: true,
});

export default Proxy;
