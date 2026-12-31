import type { PageConfig } from "next";
import type { PageWithLayout } from "./_app";
import CodeBlock from "../components/code-block.component";
import { A, Code, H2, List, P, PageHeader } from "../components/prose.component";
import docsLayout, { type Sections } from "../layouts/docs";
import { repositoryUrl } from "../layouts/nav";
import { price } from "../price";

// static markup and plain links: nothing to hydrate, so ship no JavaScript
export const config: PageConfig = { unstable_runtimeJS: false };

const sections = {
  proxy: "Run the Proxy",
  next: "Next.js",
  astro: "Astro",
  "react-vite": "React with Vite",
  vue: "Vue and Nuxt",
  svelte: "Svelte and SvelteKit",
  solid: "Solid and SolidStart",
  preact: "Preact",
  react: "Another React App",
  vite: "TanStack Start and React Router",
  check: "Check That It Works",
  local: "Images on Your Own Machine",
} satisfies Sections;

const Install: PageWithLayout = () => (
  <>
    <PageHeader title="Installation">
      <p>
        micro-image has two parts: a proxy you run in a container, and a package for your app. There
        are packages for <A href="#next">Next.js</A>, <A href="#astro">Astro</A>,{" "}
        <A href="#react-vite">React with Vite</A>, <A href="#vue">Vue</A>,{" "}
        <A href="#svelte">Svelte</A>, <A href="#solid">Solid</A>, <A href="#preact">Preact</A> and{" "}
        <A href="#react">other React apps</A>.
      </p>
      <p>{price}</p>
    </PageHeader>

    <H2 id="proxy">{sections.proxy}</H2>
    <CodeBlock title="Terminal" language="sh">
      {`docker run -p 4000:4000 \\
  -v micro-image-cache:/cache -e CACHE_DIR=/cache \\
  -e ALLOWED_IMAGE_ORIGINS=https://example.com \\
  ghcr.io/fueled-by-donuts/micro-image-cache`}
    </CodeBlock>
    <P>
      Replace <Code>https://example.com</Code> with the address of the site that hosts your images.
      Separate several addresses with commas. The proxy refuses images from anywhere else, and it
      doesn't start without this setting.
    </P>
    <P>
      The volume keeps the resized images when the container restarts. The container needs about 800
      MB of memory. It is built for amd64, so Docker shows a warning on an Apple silicon Mac, but it
      runs. The other settings are on <A href="/proxy#settings">the proxy's page</A>.
    </P>

    <H2 id="next">{sections.next}</H2>
    <CodeBlock title="Terminal" language="sh">
      npm install @micro-image/next
    </CodeBlock>
    <P>
      Add the build plugin to your config. Set <Code>origin</Code> to your site's address, because
      the proxy downloads your photos from there:
    </P>
    <CodeBlock title="next.config.ts" language="tsx">
      {`import { withMicroImage } from "@micro-image/next/plugin";

export default withMicroImage({}, { origin: "https://example.com" });`}
    </CodeBlock>
    <P>
      The first argument is your existing config. Then set the proxy's address in your root layout:
    </P>
    <CodeBlock title="app/layout.tsx" language="tsx">
      {`import { ImageCacheProvider } from "@micro-image/next";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ImageCacheProvider cacheProxyUrl="https://images.example.com/cache">
          {children}
        </ImageCacheProvider>
      </body>
    </html>
  );
}`}
    </CodeBlock>
    <P>You can now add an image. Its path is relative to the file you write it in:</P>
    <CodeBlock title="app/page.tsx" language="tsx">
      {`import Image from "@micro-image/next";

export default function Page() {
  return <Image src="./towers.jpg" alt="Sandstone towers in a desert" />;
}`}
    </CodeBlock>
    <P>
      This works in server components, client components and the pages router. It needs Next.js 16.2
      and React 19. The other props are in <A href="/usage">Usage</A>.
    </P>

    <H2 id="astro">{sections.astro}</H2>
    <CodeBlock title="Terminal" language="sh">
      npx astro add @micro-image/astro
    </CodeBlock>
    <P>
      This adds micro-image to your config. Set <Code>site</Code> to your site's address, and{" "}
      <Code>cacheProxyUrl</Code> to the proxy's address:
    </P>
    <CodeBlock title="astro.config.mjs" language="tsx">
      {`import microImage from "@micro-image/astro";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://example.com",
  integrations: [microImage({ cacheProxyUrl: "https://images.example.com/cache" })],
});`}
    </CodeBlock>
    <P>You can now add an image. Its path is relative to the file you write it in:</P>
    <CodeBlock title="src/pages/index.astro" language="tsx">
      {`---
import { Image } from "@micro-image/astro/components";
---

<Image src="../images/towers.jpg" alt="Sandstone towers in a desert" />`}
    </CodeBlock>
    <P>
      micro-image adds no JavaScript to an Astro page. It needs Astro 7. The other props are in{" "}
      <A href="/usage">Usage</A>.
    </P>

    <H2 id="react-vite">{sections["react-vite"]}</H2>
    <CodeBlock title="Terminal" language="sh">
      npm install @micro-image/react
    </CodeBlock>
    <P>
      Add the build plugin to your Vite config, with your site's address as <Code>origin</Code>:
    </P>
    <CodeBlock title="vite.config.ts" language="tsx">
      {`import microImage from "@micro-image/react/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [microImage({ origin: "https://example.com" }), react()],
});`}
    </CodeBlock>
    <P>
      Then wrap your app in <Code>ImageCacheProvider</Code> to set the proxy's address, and add an
      image. Its path is relative to the file you write it in:
    </P>
    <CodeBlock title="src/app.tsx" language="tsx">
      {`import Image, { ImageCacheProvider } from "@micro-image/react";

export const App = () => (
  <ImageCacheProvider cacheProxyUrl="https://images.example.com/cache">
    <Image src="./towers.jpg" alt="Sandstone towers in a desert" />
  </ImageCacheProvider>
);`}
    </CodeBlock>
    <P>
      This package needs Vite 7 or 8, and React 19. In a Next.js app, use{" "}
      <A href="#next">
        <Code>@micro-image/next</Code>
      </A>
      . <A href={`${repositoryUrl}/tree/main/examples/react`}>The example app</A> also prerenders
      its page.
    </P>

    <H2 id="vue">{sections.vue}</H2>
    <CodeBlock title="Terminal" language="sh">
      npm install @micro-image/vue
    </CodeBlock>
    <P>
      Add the build plugin to your Vite config, with your site's address as <Code>origin</Code>:
    </P>
    <CodeBlock title="vite.config.ts" language="tsx">
      {`import microImage from "@micro-image/vue/vite";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [microImage({ origin: "https://example.com" }), vue()],
});`}
    </CodeBlock>
    <P>
      In Nuxt, the plugin goes under <Code>vite</Code>. It also needs <Code>devOrigin</Code>, the
      address of your dev server, because Nuxt doesn't tell Vite what it is:
    </P>
    <CodeBlock title="nuxt.config.ts" language="tsx">
      {`import microImage from "@micro-image/vue/vite";

export default defineNuxtConfig({
  vite: {
    plugins: [
      microImage({
        origin: "https://example.com",
        devOrigin: "http://localhost:3000",
      }),
    ],
  },
});`}
    </CodeBlock>
    <P>
      Then wrap your app in <Code>ImageCacheProvider</Code> to set the proxy's address, and add an
      image. Its path is relative to the file you write it in:
    </P>
    <CodeBlock title="App.vue" language="tsx">
      {`<script setup>
import Image, { ImageCacheProvider } from "@micro-image/vue";
</script>

<template>
  <ImageCacheProvider cache-proxy-url="https://images.example.com/cache">
    <Image src="./towers.jpg" alt="Sandstone towers in a desert" />
  </ImageCacheProvider>
</template>`}
    </CodeBlock>
    <P>
      The build plugin only reads components with <Code>{"<script setup>"}</Code>. This package
      needs Vue 3.5, and Vite 7 or 8. It is tested with Nuxt 4.7. There are example apps for{" "}
      <A href={`${repositoryUrl}/tree/main/examples/vue`}>Vue</A> and{" "}
      <A href={`${repositoryUrl}/tree/main/examples/nuxt`}>Nuxt</A>.
    </P>

    <H2 id="svelte">{sections.svelte}</H2>
    <CodeBlock title="Terminal" language="sh">
      npm install @micro-image/svelte
    </CodeBlock>
    <P>
      Add the build plugin to your Vite config, with your site's address as <Code>origin</Code>:
    </P>
    <CodeBlock title="vite.config.js" language="tsx">
      {`import microImage from "@micro-image/svelte/vite";
import adapter from "@sveltejs/adapter-auto";
import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    microImage({ origin: "https://example.com" }),
    sveltekit({ adapter: adapter() }),
  ],
});`}
    </CodeBlock>
    <P>
      Without SvelteKit, replace <Code>sveltekit()</Code> with <Code>svelte()</Code> from{" "}
      <Code>@sveltejs/vite-plugin-svelte</Code>. Then set the proxy's address in your root layout:
    </P>
    <CodeBlock title="src/routes/+layout.svelte" language="tsx">
      {`<script>
  import { ImageCacheProvider } from "@micro-image/svelte";

  const { children } = $props();
</script>

<ImageCacheProvider cacheProxyUrl="https://images.example.com/cache">
  {@render children()}
</ImageCacheProvider>`}
    </CodeBlock>
    <P>You can now add an image. Its path is relative to the file you write it in:</P>
    <CodeBlock title="src/routes/+page.svelte" language="tsx">
      {`<script>
  import Image from "@micro-image/svelte";
</script>

<Image src="./towers.jpg" alt="Sandstone towers in a desert" />`}
    </CodeBlock>
    <P>
      This package needs Svelte 5.20, and Vite 7 or 8. There are example apps for{" "}
      <A href={`${repositoryUrl}/tree/main/examples/svelte`}>SvelteKit</A> and{" "}
      <A href={`${repositoryUrl}/tree/main/examples/svelte-vite`}>Svelte with Vite</A>.
    </P>

    <H2 id="solid">{sections.solid}</H2>
    <CodeBlock title="Terminal" language="sh">
      npm install @micro-image/solid
    </CodeBlock>
    <P>
      Add the build plugin to your Vite config, with your site's address as <Code>origin</Code>:
    </P>
    <CodeBlock title="vite.config.ts" language="tsx">
      {`import microImage from "@micro-image/solid/vite";
import solid from "@solidjs/vite-plugin";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [microImage({ origin: "https://example.com" }), solid()],
});`}
    </CodeBlock>
    <P>In SolidStart, the plugin goes before SolidStart's own:</P>
    <CodeBlock title="vite.config.ts" language="tsx">
      {`import microImage from "@micro-image/solid/vite";
import { solidStart } from "@solidjs/start/config";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    microImage({ origin: "https://example.com" }),
    solidStart(),
    nitro(),
  ],
});`}
    </CodeBlock>
    <P>
      Then wrap your app in <Code>ImageCacheProvider</Code> to set the proxy's address, and add an
      image. Its path is relative to the file you write it in:
    </P>
    <CodeBlock title="src/app.tsx" language="tsx">
      {`import Image, { ImageCacheProvider } from "@micro-image/solid";

export const App = () => (
  <ImageCacheProvider cacheProxyUrl="https://images.example.com/cache">
    <Image src="./towers.jpg" alt="Sandstone towers in a desert" />
  </ImageCacheProvider>
);`}
    </CodeBlock>
    <P>
      This package needs Vite 8. It works with Solid 2, and with SolidStart 2 on Solid 1.9.15 or
      later. There are example apps for{" "}
      <A href={`${repositoryUrl}/tree/main/examples/solid`}>Solid</A> and{" "}
      <A href={`${repositoryUrl}/tree/main/examples/solid-start`}>SolidStart</A>.
    </P>

    <H2 id="preact">{sections.preact}</H2>
    <CodeBlock title="Terminal" language="sh">
      npm install @micro-image/preact
    </CodeBlock>
    <P>
      Add the build plugin to your Vite config, with your site's address as <Code>origin</Code>:
    </P>
    <CodeBlock title="vite.config.ts" language="tsx">
      {`import microImage from "@micro-image/preact/vite";
import preact from "@preact/preset-vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [microImage({ origin: "https://example.com" }), preact()],
});`}
    </CodeBlock>
    <P>
      Then wrap your app in <Code>ImageCacheProvider</Code> to set the proxy's address, and add an
      image. Its path is relative to the file you write it in:
    </P>
    <CodeBlock title="src/app.tsx" language="tsx">
      {`import Image, { ImageCacheProvider } from "@micro-image/preact";

export const App = () => (
  <ImageCacheProvider cacheProxyUrl="https://images.example.com/cache">
    <Image src="./towers.jpg" alt="Sandstone towers in a desert" />
  </ImageCacheProvider>
);`}
    </CodeBlock>
    <P>
      This package needs Preact 11, or 10.19 and later, and Vite 7 or 8. It doesn't need{" "}
      <Code>preact/compat</Code>.{" "}
      <A href={`${repositoryUrl}/tree/main/examples/preact`}>The example app</A> also prerenders its
      page.
    </P>

    <H2 id="react">{sections.react}</H2>
    <CodeBlock title="Terminal" language="sh">
      npm install @micro-image/image
    </CodeBlock>
    <P>
      This package has the component without the build plugin. It needs React 19. Wrap your app in{" "}
      <Code>ImageCacheProvider</Code> to set the proxy's address:
    </P>
    <CodeBlock title="app.tsx" language="tsx">
      {`import { ImageCacheProvider } from "@micro-image/image";
import { Page } from "./page";

export const App = () => (
  <ImageCacheProvider cacheProxyUrl="https://images.example.com/cache">
    <Page />
  </ImageCacheProvider>
);`}
    </CodeBlock>
    <P>Without the build plugin, you write the photo's full URL, width and height:</P>
    <CodeBlock title="page.tsx" language="tsx">
      {`import Image from "@micro-image/image";

export const Page = () => (
  <Image
    src="https://example.com/towers.jpg"
    alt="Sandstone towers in a desert"
    width={3}
    height={2}
  />
);`}
    </CodeBlock>
    <P>
      <Code>width</Code> and <Code>height</Code> only set the image's proportions, so <Code>3</Code>{" "}
      and <Code>2</Code> give the same result as <Code>1200</Code> and <Code>800</Code>. The image
      is as wide as the element around it.
    </P>

    <H2 id="vite">{sections.vite}</H2>
    <P>
      Both use the package for React with Vite, <Code>@micro-image/react</Code>. There are example
      apps for <A href={`${repositoryUrl}/tree/main/examples/tanstack-start`}>TanStack Start</A> and{" "}
      <A href={`${repositoryUrl}/tree/main/examples/react-router`}>React Router</A>.
    </P>
    <P>
      In TanStack Start, add the build plugin to your Vite config, with your site's address as{" "}
      <Code>origin</Code>:
    </P>
    <CodeBlock title="vite.config.ts" language="tsx">
      {`import microImage from "@micro-image/react/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [microImage({ origin: "https://example.com" }), tanstackStart(), react()],
});`}
    </CodeBlock>
    <P>In React Router, the plugin goes next to React Router's own:</P>
    <CodeBlock title="vite.config.ts" language="tsx">
      {`import microImage from "@micro-image/react/vite";
import { reactRouter } from "@react-router/dev/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [microImage({ origin: "https://example.com" }), reactRouter()],
});`}
    </CodeBlock>
    <P>
      Then set the proxy's address in your root route, <Code>src/routes/__root.tsx</Code> or{" "}
      <Code>app/root.tsx</Code>:
    </P>
    <CodeBlock title="In the root route" language="tsx">
      {`import { ImageCacheProvider } from "@micro-image/react";

<ImageCacheProvider cacheProxyUrl="https://images.example.com/cache">
  <Outlet />
</ImageCacheProvider>`}
    </CodeBlock>
    <P>
      You can now add an image to any route's component. Its path is relative to the file you write
      it in:
    </P>
    <CodeBlock title="In a route" language="tsx">
      {`import Image from "@micro-image/react";

function Home() {
  return <Image src="../images/towers.jpg" alt="Sandstone towers in a desert" />;
}`}
    </CodeBlock>
    <P>
      It works with TanStack Start 1.132 or later, and with React Router 7.18 or later in framework
      mode. It needs React 19 and Vite 7 or 8. The newest versions ask for more: TanStack Start
      1.169 needs Vite 8, and React Router 8 needs React 19.2.7.
    </P>

    <H2 id="check">{sections.check}</H2>
    <P>
      Open your browser's network panel and reload the page. The photo should come from the proxy as{" "}
      <Code>image/avif</Code>. The <Code>width</Code> in its URL should be close to the image's
      width on the page, multiplied by your screen's pixel density.
    </P>
    <P>If the photo is missing, open its URL in a new tab. The proxy returns an error message:</P>
    <List>
      <li>
        <Code>images from https://… are not allowed</Code>: add that site to{" "}
        <Code>ALLOWED_IMAGE_ORIGINS</Code>.
      </li>
      <li>
        <Code>image is not an absolute http(s) URL</Code>: <Code>src</Code> is a path such as{" "}
        <Code>/towers.jpg</Code>. Use the full URL.
      </li>
      <li>
        <Code>could not fetch the image from upstream</Code>: the photo's URL returned an error or
        took more than 10 seconds.
      </li>
    </List>

    <H2 id="local">{sections.local}</H2>
    <P>
      The proxy refuses private addresses, so that nobody can use it to reach your internal network.
      Your dev server is on a private address, so add it to <Code>TRUSTED_ORIGINS</Code>:
    </P>
    <CodeBlock title="Terminal" language="sh">
      {`docker run -p 4000:4000 \\
  -e TRUSTED_ORIGINS=http://host.docker.internal:3000 \\
  ghcr.io/fueled-by-donuts/micro-image-cache`}
    </CodeBlock>
    <P>
      <Code>host.docker.internal</Code> is your machine's address inside a Docker Desktop container,
      where <Code>localhost</Code> is the container itself. <Code>3000</Code> is the port of your
      dev server. Astro uses <Code>4321</Code> and Vite uses <Code>5173</Code>.
    </P>
    <P>
      Read <Code>cacheProxyUrl</Code> from an environment variable that you only set in production.
      When it isn't set, micro-image uses <Code>http://localhost:4000/cache</Code>, which is where
      this command runs the proxy.
    </P>
    <P>
      The photos' URLs must use the same address as <Code>TRUSTED_ORIGINS</Code>. In Next.js, set it
      with <Code>devOrigin</Code>, which only applies to <Code>next dev</Code>:
    </P>
    <CodeBlock title="next.config.ts" language="tsx">
      {`export default withMicroImage(
  {},
  { origin: "https://example.com", devOrigin: "http://host.docker.internal:3000" }
);`}
    </CodeBlock>
    <P>Astro has the same option. Its dev server must also accept requests from the container:</P>
    <CodeBlock title="astro.config.mjs" language="tsx">
      {`export default defineConfig({
  site: "https://example.com",
  server: { host: "127.0.0.1", allowedHosts: ["host.docker.internal"] },
  integrations: [
    microImage({
      cacheProxyUrl: process.env.IMAGE_PROXY_URL,
      devOrigin: "http://host.docker.internal:4321",
    }),
  ],
});`}
    </CodeBlock>
    <P>
      The packages for Vite need the same two settings. This is the config for React. For another
      framework, replace <Code>react()</Code> with that framework's plugin:
    </P>
    <CodeBlock title="vite.config.ts" language="tsx">
      {`export default defineConfig({
  server: { host: "127.0.0.1", allowedHosts: ["host.docker.internal"] },
  plugins: [
    microImage({
      origin: "https://example.com",
      devOrigin: "http://host.docker.internal:5173",
    }),
    react(),
  ],
});`}
    </CodeBlock>
    <P>
      With <Code>@micro-image/image</Code>, use that address in <Code>src</Code>:{" "}
      <Code>http://host.docker.internal:3000/towers.jpg</Code>.
    </P>
  </>
);

Install.getLayout = docsLayout({
  title: "Install in Next.js, Astro, React, Vue, Svelte",
  description:
    "Run the micro-image proxy in a container, and add the package for your framework: Next.js, Astro, React, Vue, Svelte, Solid or Preact.",
  sections,
});

export default Install;
