import cx from "classnames";
import React from "react";
import type { PageWithLayout } from "./_app";
import BoxStage from "../figures/box-stage";
import Bars from "../figures/bars";
import { layouts, rivals, screens, strategies } from "../figures/benchmark";
import ProxyFigure from "../figures/proxy-figure";
import SiteLayout from "../layouts/site";
import { CopyButton, Highlighted, wrapOneLine } from "../components/code-block.component";
import { Segmented } from "../components/controls.component";
import { A, Code, keepName } from "../components/prose.component";
import Scroll from "../components/scroll.component";
import { price } from "../price";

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
  { value: "react", label: "React", command: "npm install @micro-image/react" },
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
  -e ALLOWED_IMAGE_ORIGINS=https://example.com \\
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
          … and 27 more, up to 3840w"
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

/** The photo of an article, on the laptop. */
const laptop = screens.find(({ name }) => name === "Laptop")!;
const article = (["micro-image", ...rivals] as const).map((name) => ({
  name,
  own: name === "micro-image",
  value: laptop.ms[strategies.indexOf(name)][layouts.indexOf("768px column")],
}));

const Home: PageWithLayout = () => (
  <main id="content" className="pb-24">
    <div className="mx-auto grid max-w-[88rem] gap-x-16 gap-y-10 px-5 pt-12 pb-10 sm:px-8 sm:pt-16 lg:grid-cols-[1fr_27rem] lg:items-end">
      <div>
        <h1 className="display max-w-[15ch] text-[clamp(2.75rem,1.4rem+4.8vw,5rem)]">
          Images Sized to the Box They Fill
        </h1>
        <p className="mt-6 max-w-[54ch] text-lg leading-relaxed text-pretty text-muted">
          micro-image is an image component for Next.js, Astro, React,{" "}
          <A href="/install#vue">Vue</A>, <A href="/install#svelte">Svelte</A>,{" "}
          <A href="/install#solid">Solid</A> and <A href="/install#preact">Preact</A>, with a proxy
          you host. It downloads each image at the width it takes up on the page, as AVIF or WebP.
        </p>
      </div>
      <Commands />
    </div>
    <BoxStage />

    <Section title="micro-image Writes the srcset for You">
      <Lead>
        The HTML lists every file the browser can pick from, so the download doesn't wait for
        JavaScript. micro-image also reserves space for the photo, so the text below it doesn't
        move.
      </Lead>
      <div className="mt-10 grid overflow-hidden rounded-xl border border-line bg-panel lg:grid-cols-[1fr_1.6fr] [&>*+*]:border-line max-lg:[&>*+*]:border-t lg:[&>*+*]:border-l">
        <Listing title="What you write" code={written} />
        <Listing title="What the browser gets, shortened" code={rendered} />
      </div>
      <div className="mt-6">
        <Text>
          The build plugin fills in the photo's URL, width and height. It works in Next.js, Astro
          and Vite.
        </Text>
      </div>
      <p className="mt-3 flex flex-wrap gap-x-8 text-[0.9375rem]">
        <A alone href="/how-it-works">
          See how the browser picks a file
        </A>
        <A alone href="/build-plugin">
          See what the build adds
        </A>
      </p>
    </Section>

    <Section title="The First Photo in 176 ms, Not 229">
      <div className="grid gap-x-16 lg:grid-cols-[1fr_1.15fr]">
        <div>
          <Lead>
            This is a 768px photo in an article, on a laptop with a 2× screen. Every tool is told
            how wide the photo is. micro-image downloads 107 KB and next/image downloads 175 KB, so
            the photo is there sooner. With AVIF turned on, next/image takes the same time.
          </Lead>
          <p className="mt-3 text-[0.9375rem]">
            <A alone href="/comparison">
              Compare other screens and layouts
            </A>
          </p>
        </div>
        <div className="mt-10 lg:mt-6">
          <Bars
            bars={article}
            max={Math.max(...article.map(({ value }) => value))}
            format={(value) => `${value} ms`}
          />
        </div>
      </div>
    </Section>

    <Section title="The Proxy Does Each Step Once">
      <Lead>
        Large photos are slow to download and to decode. The proxy does each step once, shares it
        between requests, and keeps the result for later ones.
      </Lead>
      <ProxyFigure />
    </Section>

    <Section title="Before You Use It">
      <div className="mt-8 grid gap-x-16 gap-y-8 md:grid-cols-2">
        <Text>
          {price} micro-image is at version {process.env.MICRO_IMAGE_VERSION}, so breaking changes
          can still happen. <A href="/install">Installation</A> lists the versions it needs of each
          framework.
        </Text>
        <Text>
          micro-image doesn't resize animated GIFs yet. Set <Code>sizes</Code> on the first photo of
          a page, so that <A href="/usage#first">it loads as early as it can</A>.
        </Text>
      </div>
    </Section>
  </main>
);

Home.getLayout = (page) => (
  <SiteLayout
    title="micro-image: self-hosted responsive image component"
    description="An image component for Next.js, Astro, React, Vue, Svelte, Solid and Preact, with a proxy you host. Each image downloads at the width it has on the page."
  >
    {page}
  </SiteLayout>
);

export default Home;
