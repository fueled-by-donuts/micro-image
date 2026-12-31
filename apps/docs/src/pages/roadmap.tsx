import type { PageConfig } from "next";
import type { PageWithLayout } from "./_app";
import { A, Code, H2, List, P, PageHeader } from "../components/prose.component";
import docsLayout, { type Sections } from "../layouts/docs";
import { repositoryUrl } from "../layouts/nav";

// static markup and plain links: nothing to hydrate, so ship no JavaScript
export const config: PageConfig = { unstable_runtimeJS: false };

const sections = {
  today: "Works Today",
  next: "Next",
  later: "Later",
  never: "Not Planned",
} satisfies Sections;

const issue = (number: number) => `${repositoryUrl}/issues/${number}`;

const Roadmap: PageWithLayout = () => (
  <>
    <PageHeader title="Roadmap">
      <p>
        micro-image is at version {process.env.MICRO_IMAGE_VERSION}. Breaking changes can still
        happen before 1.0, and they are listed in{" "}
        <A href={`${repositoryUrl}/blob/main/packages/micro-image-image/CHANGELOG.md`}>
          the changelog
        </A>
        .
      </p>
    </PageHeader>

    <H2 id="today">{sections.today}</H2>
    <List>
      <li>
        <A href="/install">Packages for Next.js, Astro and React</A>. The Next.js and Astro packages
        include <A href="/build-plugin">the build plugin</A>.
      </li>
      <li>A proxy container that serves AVIF and WebP, with a memory cache and a disk cache.</li>
      <li>
        Support for <A href="/providers">ipx and imgproxy</A> instead of the proxy.
      </li>
      <li>
        Photos whose URL is only known at runtime, <A href="/usage#src">without a size</A>, on pages
        that Next.js or Astro renders on a server.
      </li>
    </List>

    <H2 id="next">{sections.next}</H2>
    <List>
      <li>
        A package for React with Vite, including the build plugin.{" "}
        <A href={`${repositoryUrl}/tree/main/examples/react`}>The example app</A> already uses it.
        It also works in <A href="/install#vite">TanStack Start and React Router</A>.
      </li>
      <li>
        A package for Svelte and SvelteKit, including the build plugin.{" "}
        <A href={`${repositoryUrl}/tree/main/examples/svelte`}>The example app</A> already uses it.
      </li>
      <li>
        A package for Vue and Nuxt, including the build plugin. The{" "}
        <A href={`${repositoryUrl}/tree/main/examples/vue`}>Vue</A> and{" "}
        <A href={`${repositoryUrl}/tree/main/examples/nuxt`}>Nuxt</A> example apps already use it.
      </li>
      <li>
        A package for Solid, including the build plugin.{" "}
        <A href={`${repositoryUrl}/tree/main/examples/solid`}>The example app</A> already uses it.
      </li>
      <li>
        A package for Preact with Vite.{" "}
        <A href={`${repositoryUrl}/tree/main/examples/preact`}>The example app</A> already uses it.
      </li>
      <li>
        <A href={`${repositoryUrl}/tree/main/packages/micro-image-flutter`}>A Flutter widget</A>.
        You can install it from Git today. It isn't on pub.dev yet.
      </li>
      <li>
        <A href={issue(57)}>Animated GIFs</A> resized and converted to animated WebP.
      </li>
      <li>
        <A href={issue(56)}>Smaller PNGs</A>. The proxy only compresses them losslessly today.
      </li>
      <li>
        <A href={issue(58)}>AVIF and TIFF originals</A>. The proxy doesn't resize them today.
      </li>
    </List>

    <H2 id="later">{sections.later}</H2>
    <List>
      <li>
        Photos whose URL is only known at runtime, without a size, in the other frameworks that
        render pages on a server.
      </li>
      <li>A hosted proxy, with the same features as the one you run yourself.</li>
    </List>

    <H2 id="never">{sections.never}</H2>
    <List>
      <li>A CDN. You can put any CDN in front of the proxy.</li>
      <li>
        The layout modes of next/image, such as <Code>fill</Code>. Set the size in CSS instead.
      </li>
    </List>
    <P>
      Something missing? <A href={`${repositoryUrl}/issues`}>Open an issue</A>.
    </P>
  </>
);

Roadmap.getLayout = docsLayout({
  title: "Roadmap",
  description: "What works in micro-image today, what comes next, and what it won't do.",
  sections,
});

export default Roadmap;
