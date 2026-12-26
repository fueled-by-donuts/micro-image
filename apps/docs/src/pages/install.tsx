import type { PageConfig } from "next";
import type { PageWithLayout } from "./_app";
import CodeBlock from "../components/code-block.component";
import { A, Code, H2, List, P, PageHeader } from "../components/prose.component";
import docsLayout, { type Sections } from "../layouts/docs";
import { repositoryUrl } from "../layouts/nav";

// static markup and plain links: nothing to hydrate, so ship no JavaScript
export const config: PageConfig = { unstable_runtimeJS: false };

const sections = {
  proxy: "Run the Proxy",
  next: "Next.js",
  astro: "Astro",
  react: "Another React App",
  check: "Check That It Works",
  local: "Images on Your Own Machine",
} satisfies Sections;

const Install: PageWithLayout = () => (
  <>
    <PageHeader title="Installation">
      <p>
        micro-image needs a proxy your visitors can reach, and a package in your app. The proxy is
        one container, with no database behind it. There is a package for{" "}
        <A href="#next">Next.js</A>, one for <A href="#astro">Astro</A> and one for{" "}
        <A href="#react">any other React app</A>. Vue and Svelte{" "}
        <A href="/roadmap#next">come next</A>.
      </p>
    </PageHeader>

    <H2 id="proxy">{sections.proxy}</H2>
    <CodeBlock title="Terminal" language="sh">
      {`docker run -p 4000:4000 \\
  -v micro-image-cache:/cache -e CACHE_DIR=/cache \\
  -e ALLOWED_IMAGE_ORIGINS=https://example.com \\
  ghcr.io/fueled-by-donuts/micro-image-cache`}
    </CodeBlock>
    <P>
      Replace <Code>https://example.com</Code> with the site your images are on, or several sites
      separated by commas. The proxy refuses any other. If you leave the setting out, anyone who
      finds your proxy can use it to resize any public image.
    </P>
    <P>
      The volume keeps finished files when the container restarts. Give the container about 800 MB
      of memory. The image is built for amd64, and Docker on an Apple silicon Mac runs it with a
      warning. <A href="/proxy#settings">The proxy's page</A> lists the other settings.
    </P>

    <H2 id="next">{sections.next}</H2>
    <CodeBlock title="Terminal" language="sh">
      npm install @micro-image/next
    </CodeBlock>
    <P>
      The package reads your photos while Next.js builds, through a plugin in your config. The proxy
      then downloads them from your site, so give the plugin your site's address as{" "}
      <Code>origin</Code>:
    </P>
    <CodeBlock title="next.config.ts" language="tsx">
      {`import { withMicroImage } from "@micro-image/next/plugin";

export default withMicroImage({}, { origin: "https://example.com" });`}
    </CodeBlock>
    <P>
      The first argument is the config you already have. In your root layout, say where the proxy
      is:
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
    <P>An image is now one line. Its path starts from the file you write it in:</P>
    <CodeBlock title="app/page.tsx" language="tsx">
      {`import Image from "@micro-image/next";

export default function Page() {
  return <Image src="./towers.jpg" alt="Sandstone towers in a desert" />;
}`}
    </CodeBlock>
    <P>
      This works in server components, in client components and in the pages router. It needs
      Next.js 16.2 and React 19. <A href="/usage">Usage</A> goes through the other props.
    </P>

    <H2 id="astro">{sections.astro}</H2>
    <CodeBlock title="Terminal" language="sh">
      npx astro add @micro-image/astro
    </CodeBlock>
    <P>
      This adds micro-image to your config. Give it the address of your site, where the proxy
      downloads your photos, and the address of the proxy:
    </P>
    <CodeBlock title="astro.config.mjs" language="tsx">
      {`import microImage from "@micro-image/astro";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://example.com",
  integrations: [microImage({ cacheProxyUrl: "https://images.example.com/cache" })],
});`}
    </CodeBlock>
    <P>An image is now one line. Its path starts from the file you write it in:</P>
    <CodeBlock title="src/pages/index.astro" language="tsx">
      {`---
import { Image } from "@micro-image/astro/components";
---

<Image src="../images/towers.jpg" alt="Sandstone towers in a desert" />`}
    </CodeBlock>
    <P>
      The image adds no JavaScript to the page. It needs Astro 7. <A href="/usage">Usage</A> goes
      through the other props.
    </P>

    <H2 id="react">{sections.react}</H2>
    <CodeBlock title="Terminal" language="sh">
      npm install @micro-image/image
    </CodeBlock>
    <P>
      This is the component without the build plugin. It needs React 19. Tell it where the proxy is,
      once, around everything that shows images:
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
    <P>
      Nothing reads the photo while your app builds, so write its full URL and its shape yourself:
    </P>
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
      <Code>width</Code> and <Code>height</Code> give the shape and nothing else, so <Code>3</Code>{" "}
      and <Code>2</Code> do the same as <Code>1200</Code> and <Code>800</Code>. The image is as wide
      as the element around it.
    </P>
    <P>
      A package for React with Vite, with the build plugin in it, isn't on npm yet.{" "}
      <A href={`${repositoryUrl}/tree/main/examples/react`}>The example app</A> shows it working.
    </P>

    <H2 id="check">{sections.check}</H2>
    <P>
      Open your browser's network panel and reload the page. The photo should come from the proxy,
      as <Code>image/avif</Code>, with a <Code>width</Code> in its URL close to the width of the box
      times the density of your screen.
    </P>
    <P>If it doesn't, open the image's URL. The proxy answers with what went wrong:</P>
    <List>
      <li>
        <Code>images from https://… are not allowed</Code>: that site is missing from{" "}
        <Code>ALLOWED_IMAGE_ORIGINS</Code>.
      </li>
      <li>
        <Code>image is not an absolute http(s) URL</Code>: <Code>src</Code> is a path like{" "}
        <Code>/towers.jpg</Code>. Write the whole URL.
      </li>
      <li>
        <Code>could not fetch the image from upstream</Code>: the photo's URL returned an error, or
        took more than 10 seconds.
      </li>
    </List>

    <H2 id="local">{sections.local}</H2>
    <P>
      The proxy refuses private addresses, so that nobody can use it to look around your network.
      While you develop, your photos are on one of them. <Code>TRUSTED_ORIGINS</Code> lets the proxy
      reach a site you name:
    </P>
    <CodeBlock title="Terminal" language="sh">
      {`docker run -p 4000:4000 \\
  -e TRUSTED_ORIGINS=http://host.docker.internal:3000 \\
  ghcr.io/fueled-by-donuts/micro-image-cache`}
    </CodeBlock>
    <P>
      Inside the container, <Code>localhost</Code> is the container.{" "}
      <Code>host.docker.internal</Code> is your machine on Docker Desktop, and <Code>3000</Code> is
      the port of your dev server. Astro's is <Code>4321</Code>.
    </P>
    <P>
      Read <Code>cacheProxyUrl</Code> from an environment variable that is only set for your site.
      Without it, micro-image uses <Code>http://localhost:4000/cache</Code>, where this command puts
      the proxy.
    </P>
    <P>
      The photos' URLs need the same name as <Code>TRUSTED_ORIGINS</Code>. In Next.js,{" "}
      <Code>devOrigin</Code> sets it for <Code>next dev</Code>:
    </P>
    <CodeBlock title="next.config.ts" language="tsx">
      {`export default withMicroImage(
  {},
  { origin: "https://example.com", devOrigin: "http://host.docker.internal:3000" }
);`}
    </CodeBlock>
    <P>
      Astro has the same option. Its dev server also has to listen where the container can reach it,
      and accept requests made to that name:
    </P>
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
      In another React app, write <Code>src</Code> with that name:{" "}
      <Code>http://host.docker.internal:3000/towers.jpg</Code>.
    </P>
  </>
);

Install.getLayout = docsLayout({
  title: "Installation",
  description:
    "Run the micro-image proxy in a container, and add the package for Next.js, Astro or React to your app.",
  sections,
});

export default Install;
