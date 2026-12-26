import cx from "classnames";
import React from "react";
import type { PageWithLayout } from "./_app";
import BoxStage from "../figures/box-stage";
import Bars from "../figures/bars";
import { screens, strategies } from "../figures/benchmark";
import ProxyFigure from "../figures/proxy-figure";
import SiteLayout from "../layouts/site";
import { CopyButton, Highlighted, wrapOneLine } from "../components/code-block.component";
import { Segmented } from "../components/controls.component";
import { A, Code, keepName } from "../components/prose.component";
import Scroll from "../components/scroll.component";

function Command({ title, children }: { title: React.ReactNode; children: string }) {
  return (
    <div data-code className="rounded-lg border border-line bg-panel">
      <div className="flex min-h-10 items-center justify-between gap-2 pr-1.5 pl-4 text-[0.8125rem] text-muted">
        {title}
        <CopyButton />
      </div>
      <Scroll as="pre" className="px-4 pb-3.5">
        {/* small enough on a phone for the longest line to fit */}
        <code className="text-xs font-stretch-[75%] sm:text-[0.8125rem] sm:font-stretch-[78%]">
          {children}
        </code>
      </Scroll>
    </div>
  );
}

const frameworks = [
  { value: "next", label: "Next.js", command: "npm install @micro-image/next" },
  { value: "astro", label: "Astro", command: "npx astro add @micro-image/astro" },
  { value: "react", label: "React", command: "npm install @micro-image/image" },
] as const;

/** Both commands. The proxy's is the same whatever the framework. */
function Commands() {
  const [framework, setFramework] = React.useState<(typeof frameworks)[number]["value"]>("next");
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Command
        title={
          // its edge is as far from the box's side as from the top
          <div className="-ml-2.5 py-1.5">
            <Segmented
              label="Your framework"
              labelHidden
              options={frameworks}
              value={framework}
              onChange={setFramework}
            />
          </div>
        }
      >
        {frameworks.find(({ value }) => value === framework)!.command}
      </Command>
      <Command title="The proxy">
        {`docker run -p 4000:4000 \\
  ghcr.io/fueled-by-donuts/micro-image-cache`}
      </Command>
      <p className="-mt-1 text-[0.9375rem]">
        <A alone href="/install">
          Set up the component and the proxy
        </A>
      </p>
    </div>
  );
}

const written = `<Image src="./towers.jpg" alt="Sandstone towers" />`;

const rendered = `<img
  srcset="https://images.example.com/cache?image=…&width=100 100w,
          https://images.example.com/cache?image=…&width=200 200w,
          … and 17 more, up to 1900w"
  sizes="auto, …"
  loading="lazy"
  alt="Sandstone towers"
>`;

function Listing({ title, code }: { title: string; code: string }) {
  return (
    <div className="min-w-0 px-5 py-5 sm:px-6">
      <p className="mb-3 text-[0.8125rem] text-muted">{title}</p>
      <Scroll as="pre" className="text-[0.8125rem] leading-6">
        <code className={cx("font-stretch-[78%]", wrapOneLine(code))}>
          <Highlighted code={code} language="tsx" />
        </code>
      </Scroll>
    </div>
  );
}

function Section({ title, children }: React.PropsWithChildren<{ title: string }>) {
  return (
    <section className="mx-auto max-w-[88rem] px-5 pt-20 sm:px-8 sm:pt-28">
      <h2 className="display max-w-[22ch] text-3xl sm:text-[2.75rem]">{keepName(title)}</h2>
      {children}
    </section>
  );
}

const Lead = ({ children }: React.PropsWithChildren) => (
  <p className="mt-5 max-w-[60ch] text-lg leading-relaxed text-pretty text-muted">
    {keepName(children)}
  </p>
);

const Text = ({ children }: React.PropsWithChildren) => (
  <p className="max-w-[60ch] text-[1.0625rem] leading-[1.7] text-pretty">{keepName(children)}</p>
);

/** The laptop's thumbnail: where the width of the box matters most. */
const laptop = screens.find(({ name }) => name === "Laptop")!;
const thumbnail = [
  { strategy: "micro-image", name: "micro-image" },
  { strategy: "Hand-written sizes", name: "An img with sizes written by hand" },
  { strategy: "next/image, AVIF", name: `next/image as AVIF, sizes="100vw"` },
  { strategy: "next/image, WebP", name: `next/image as WebP, sizes="100vw"` },
].map(({ strategy, name }) => ({
  name,
  own: strategy === "micro-image",
  value: laptop.kb[(strategies as readonly string[]).indexOf(strategy)][3],
}));

const Home: PageWithLayout = () => (
  <main id="content" className="pb-24">
    <div className="mx-auto grid max-w-[88rem] gap-x-16 gap-y-10 px-5 pt-12 pb-10 sm:px-8 sm:pt-16 lg:grid-cols-[1fr_27rem] lg:items-end">
      <div>
        <h1 className="display max-w-[15ch] text-[clamp(2.75rem,1.4rem+4.8vw,5rem)]">
          Images Sized to the Box They Fill
        </h1>
        <p className="mt-6 max-w-[54ch] text-lg leading-relaxed text-pretty text-muted">
          micro-image is an image component for Next.js, Astro and React (
          <A href="/roadmap#next">more coming soon</A>), and a proxy you host. The component asks
          for a file about as wide as the box it renders into. The proxy cuts that file from your
          original, and sends AVIF or WebP when the browser accepts it.
        </p>
      </div>
      <Commands />
    </div>
    <BoxStage />

    <Section title="micro-image Writes the srcset for You">
      <Lead>
        The HTML lists every file the browser could need, so the download starts without waiting for
        JavaScript. micro-image keeps a box of the right shape free, and the text under it doesn't
        move when the photo arrives.
      </Lead>
      <div className="mt-10 grid overflow-hidden rounded-xl border border-line bg-panel lg:grid-cols-[1fr_1.6fr] [&>*+*]:border-line max-lg:[&>*+*]:border-t lg:[&>*+*]:border-l">
        <Listing title="What you write" code={written} />
        <Listing title="What the browser gets, shortened" code={rendered} />
      </div>
      <div className="mt-6">
        <Text>
          In Next.js and Astro, the build reads the photo from your project, so you don't write its
          URL, its width or its height. In another React app, you write all three.
        </Text>
      </div>
      <p className="mt-3 flex flex-wrap gap-x-8 text-[0.9375rem]">
        <A alone href="/how-it-works">
          See how the browser chooses
        </A>
        <A alone href="/build-plugin">
          See what the build adds
        </A>
      </p>
    </Section>

    <Section title="15 KB for a Thumbnail, Not 665">
      <div className="grid gap-x-16 lg:grid-cols-[1fr_1.15fr]">
        <div>
          <Lead>
            This is a 240 pixel thumbnail on a laptop with a 2× screen, cut from a photo 5272 pixels
            wide. Most of the difference is width: with <Code>sizes="100vw"</Code>, a browser
            downloads a file as wide as the window, whatever the box.
          </Lead>
          <p className="mt-3 text-[0.9375rem]">
            <A alone href="/comparison">
              Compare other screens and layouts
            </A>
          </p>
        </div>
        <div className="mt-10 lg:mt-6">
          <Bars bars={thumbnail} max={665} format={(value) => `${value} KB`} />
        </div>
      </div>
    </Section>

    <Section title="The Proxy Does Each Step Once">
      <Lead>
        Large photos are slow to download and to decode. When several requests need the same step,
        the proxy does it once for all of them, and keeps what comes out for the next request.
      </Lead>
      <ProxyFigure />
    </Section>

    <Section title="Before You Use It">
      <div className="mt-8 grid gap-x-16 gap-y-8 md:grid-cols-2">
        <Text>
          micro-image is at version {process.env.MICRO_IMAGE_VERSION}, and a release can still
          change a prop or a URL. It needs Next.js 16.2, Astro 7 or React 19. A React app built with
          Vite has <A href="/roadmap">no build plugin on npm yet</A>.
        </Text>
        <Text>
          An animated GIF goes through at its full size. The first photo on a page needs its{" "}
          <Code>sizes</Code> written to load as early as it can. <A href="/roadmap">The roadmap</A>{" "}
          says what comes next, and <A href="/comparison">the comparison</A> says where micro-image
          is slower.
        </Text>
      </div>
    </Section>
  </main>
);

Home.getLayout = (page) => (
  <SiteLayout
    title="micro-image: images sized to the box they fill"
    description="An image component for Next.js, Astro and React, and a self-hosted proxy. Each image downloads at the width of the box it renders into, as AVIF or WebP."
  >
    {page}
  </SiteLayout>
);

export default Home;
