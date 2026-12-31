import type { PageWithLayout } from "./_app";
import CodeBlock from "../components/code-block.component";
import { A, Code, H2, List, P, PageHeader, Table } from "../components/prose.component";
import PluginFigure from "../figures/plugin-figure";
import docsLayout from "../layouts/docs";

const BuildPlugin: PageWithLayout = () => (
  <>
    <PageHeader title="Build Plugin">
      <p>
        The package for each framework includes a build plugin. It reads each photo at build time
        and fills in the URL, the width and the height, so you only write{" "}
        <Code>{`<Image src="./towers.jpg" />`}</Code>. <A href="/install#next">Installation</A> has
        the setup.
      </p>
    </PageHeader>
    <PluginFigure />

    <H2 id="gains">What It Adds</H2>
    <List>
      <li>
        The photo's proportions, so you don't write <Code>width</Code> and <Code>height</Code>.
      </li>
      <li>The photo's real width, so micro-image doesn't list files wider than the original.</li>
      <li>
        A placeholder, 16 pixels wide and included in the HTML. In React, an eager image without{" "}
        <Code>sizes</Code> shows it until the photo arrives.
      </li>
    </List>

    <H2 id="leaves">What It Skips</H2>
    <P>
      The plugin only changes an <Code>{`<Image>`}</Code> from micro-image whose <Code>src</Code> is
      the path to a photo in your project. It skips:
    </P>
    <List>
      <li>
        A <Code>src</Code> that is a variable or a full URL.
      </li>
      <li>
        An element with a spread, such as <Code>{`{...props}`}</Code>, because the spread could
        contain another <Code>src</Code>.
      </li>
      <li>An SVG, because it has no pixels to resize.</li>
      <li>
        An <Code>Image</Code> from another package or from your own code.
      </li>
    </List>

    <P>
      For a photo with a full URL, set <Code>width</Code> and <Code>height</Code>. You can leave
      them out in Astro, and in a Next.js server component that imports <Code>Image</Code> from{" "}
      <Code>@micro-image/next/server</Code>. The server then asks the proxy for the photo's size.
      That also needs <Code>cacheProxyUrl</Code> in the Next.js plugin's options, and it doesn't
      work with ipx or imgproxy.
    </P>
    <P>
      If you can't write a photo's path in <Code>src</Code>, import the photo with{" "}
      <Code>?micro</Code> and pass it as <Code>_micro</Code>:
    </P>
    <CodeBlock title="page.tsx" language="tsx">
      {`import towers from "./towers.jpg?micro";

export const Hero = () => <Image _micro={towers} alt="Sandstone towers" />;`}
    </CodeBlock>
    <P>
      If the plugin misses a relative path, micro-image throws an error that says what to check.
    </P>

    <H2 id="address">Where the Proxy Finds Your Photos</H2>
    <P>The proxy downloads photos from your site, so the plugin needs your site's address:</P>
    <Table
      wrap
      head={["Setting", "Framework", "What it does"]}
      rows={[
        [
          "`origin`",
          "Next.js, Vite",
          "Your site's address, required to build. If you set `assetPrefix` in Next.js, the plugin uses that instead.",
        ],
        ["`site`", "Astro", "Your site's address. This is Astro's own setting."],
        [
          "`devOrigin`",
          "All",
          "The address where the proxy reaches your dev server. The default is `http://localhost` with the server's port. Nuxt always needs it.",
        ],
      ]}
    />
    <P>
      A proxy in Docker can't reach <Code>localhost</Code>, so set <Code>devOrigin</Code>.{" "}
      <A href="/install#local">Installation</A> has the settings for each framework.
    </P>

    <H2 id="vite">Vite</H2>
    <P>
      The packages for <A href="/install#react-vite">React</A>, <A href="/install#vue">Vue</A>,{" "}
      <A href="/install#svelte">Svelte</A>, <A href="/install#solid">Solid</A> and{" "}
      <A href="/install#preact">Preact</A> each include a Vite plugin, with the same two options.
    </P>
  </>
);

BuildPlugin.getLayout = docsLayout({
  title: "Image Build Plugin for Next.js, Astro and Vite",
  description:
    "The build plugin for Next.js, Astro and Vite reads your photos, so an Image needs only a relative src.",
  wide: true,
});

export default BuildPlugin;
