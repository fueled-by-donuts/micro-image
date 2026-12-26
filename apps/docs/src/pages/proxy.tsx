import type { PageWithLayout } from "./_app";
import CodeBlock from "../components/code-block.component";
import { A, Code, Contents, H2, List, P, PageHeader, Table } from "../components/prose.component";
import UrlFigure from "../figures/url-figure";
import docsLayout, { type Sections } from "../layouts/docs";
import { repositoryUrl } from "../layouts/nav";

const sections = {
  parameters: "Parameters",
  answer: "What It Answers",
  settings: "Settings",
  production: "Before You Put It Online",
} satisfies Sections;

const Proxy: PageWithLayout = () => (
  <>
    <PageHeader title="The Proxy">
      <p>
        The proxy is a web server with one job. Give it the URL of an image and a width, and it
        answers with that image at that width. The component writes these URLs for you, and anything
        else that can load an image can use them too.
      </p>
    </PageHeader>
    <UrlFigure />
    <Contents sections={sections} />

    <H2 id="parameters">{sections.parameters}</H2>
    <Table
      wrap
      head={["Name", "Value", "What it does"]}
      rows={[
        ["`image`", "a full URL", "The original, encoded with `encodeURIComponent`. Required."],
        [
          "`width`",
          "1 to 4096",
          "The width of the answer in pixels. The height follows. An image is never made larger than its original.",
        ],
        [
          "`quality`",
          "1 to 100",
          "50 for AVIF and 75 for WebP and JPEG when it isn't set. PNG and GIF ignore it.",
        ],
        [
          "`format`",
          "`avif`, `webp`, `jpeg`, `png`, `gif` or `original`",
          "Always answers in that format. When it isn't set, the proxy goes by the browser's `Accept` header.",
        ],
        ["`blur`", "1 to 50", "The radius of a blur."],
      ]}
    />
    <P>
      A width, quality or blur over its limit is brought down to it. A format that isn't on the list
      gets a 400 that names the ones that are.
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
      <Code>Cache-Control</Code> lets browsers and CDNs keep the file for 30 days. If you replace a
      photo, give the new one another URL. <Code>Vary: Accept</Code> says that the answer depends on
      the browser, so a CDN in front of the proxy needs <Code>Accept</Code> in its cache key.
    </P>
    <P>
      The proxy resizes JPEG, PNG, WebP and still GIF. It sends an animated image on as it is,
      because resizing one would keep only its first frame. Anything else, SVG included, also goes
      through unchanged.
    </P>

    <H2 id="settings">{sections.settings}</H2>
    <P>Each one is an environment variable, and the proxy starts without any of them.</P>
    <Table
      wrap
      head={["Name", "Default", "What it does"]}
      rows={[
        [
          "`ALLOWED_IMAGE_ORIGINS`",
          "every\u00a0site",
          "The sites it takes images from, separated by commas. Set it on any proxy that is on the internet.",
        ],
        [
          "`TRUSTED_ORIGINS`",
          "none",
          "Sites it may reach on a private address, such as your own machine.",
        ],
        [
          "`CACHE_DIR`",
          "off",
          "The folder for finished files. In the container, use `/cache` and mount a volume on it.",
        ],
        [
          "`CACHE_DISK_MAX_BYTES`",
          "1 GB",
          "How much it keeps there. A file also goes after 30 days.",
        ],
        ["`CACHE_MAX_BYTES`", "256 MB", "Memory for finished files."],
        ["`SOURCE_CACHE_MAX_BYTES`", "64 MB", "Memory for originals."],
        [
          "`DECODED_CACHE_MAX_BYTES`",
          "64 MB",
          "Memory for decoded photos, which the other widths are cut from. `0` turns it off.",
        ],
        ["`UPSTREAM_MAX_BYTES`", "32 MB", "The largest original it will download."],
        ["`UPSTREAM_TIMEOUT_MS`", "10000", "How long it waits for an original, in milliseconds."],
        [
          "`VIPS_CONCURRENCY`",
          "1",
          "Threads for one image. Raise it on a quiet machine with several cores to answer the first request for a file sooner.",
        ],
        ["`PORT`", "4000", "The port it listens on."],
      ]}
    />

    <H2 id="production">{sections.production}</H2>
    <List>
      <li>
        Set <Code>ALLOWED_IMAGE_ORIGINS</Code>. Otherwise your server resizes images for anyone who
        asks.
      </li>
      <li>
        Give the container about 800 MB of memory, or lower the three memory settings. With their
        defaults and four images at once, it peaked at 670 to 775 MB.
      </li>
      <li>
        Use <Code>GET /</Code> as the health check. It answers 200 once the proxy is ready.
      </li>
      <li>
        Put a CDN in front if your visitors are far from the server. The proxy resizes and keeps
        images, and it answers from wherever you run it.
      </li>
    </List>
    <P>
      <A href="/how-it-works#proxy">How It Works</A> shows what the proxy keeps between requests.
      The code is in <A href={`${repositoryUrl}/tree/main/apps/cache-rust`}>apps/cache-rust</A>,
      with the measurements behind these defaults.
    </P>
  </>
);

Proxy.getLayout = docsLayout({
  title: "The Proxy",
  description:
    "The URL, answers and settings of micro-image's image proxy, with a live URL to change.",
  wide: true,
});

export default Proxy;
