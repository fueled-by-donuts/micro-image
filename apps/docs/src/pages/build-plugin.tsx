import type { PageWithLayout } from "./_app";
import CodeBlock from "../components/code-block.component";
import { A, Code, H2, List, P, PageHeader, Table } from "../components/prose.component";
import PluginFigure from "../figures/plugin-figure";
import docsLayout from "../layouts/docs";
import { repositoryUrl } from "../layouts/nav";

const BuildPlugin: PageWithLayout = () => (
  <>
    <PageHeader title="Build Plugin">
      <p>
        The Next.js and Astro packages include a build plugin. It reads each photo at build time and
        fills in the URL, the width and the height, so you only write{" "}
        <Code>{`<Image src="./towers.jpg" />`}</Code>. <A href="/install#next">Installation</A> has
        the setup.
      </p>
    </PageHeader>
    <PluginFigure />

    <H2 id="gains">What It Adds</H2>
    <List>
      <li>
        The photo's shape. You don't type <Code>width</Code> and <Code>height</Code>, and they can't
        be wrong.
      </li>
      <li>
        The photo's real width. The component stops its list of files there, because a wider one
        would hold no more detail.
      </li>
      <li>
        A placeholder, 16 pixels wide and part of the HTML. In React, an eager image with no{" "}
        <Code>sizes</Code> shows it while micro-image measures the box and the photo downloads.
      </li>
    </List>

    <H2 id="leaves">What It Leaves Alone</H2>
    <P>
      The plugin changes an <Code>{`<Image>`}</Code> only when it is certain the element is
      micro-image's and the photo is a file in your project. Everything else stays as you wrote it:
    </P>
    <List>
      <li>
        a <Code>src</Code> that is a variable or a full URL;
      </li>
      <li>
        an element with a spread, such as <Code>{`{...props}`}</Code>, which could hold another{" "}
        <Code>src</Code>;
      </li>
      <li>an SVG, which has no pixels to resize;</li>
      <li>
        an <Code>Image</Code> from another package, or a component of yours with that name.
      </li>
    </List>

    <P>
      A full URL needs its <Code>width</Code> and <Code>height</Code>. For a file whose path you
      can't write in the element, import it with <Code>?micro</Code> and pass it as{" "}
      <Code>_micro</Code>. The plugin still reads it:
    </P>
    <CodeBlock title="page.tsx" language="tsx">
      {`import towers from "./towers.jpg?micro";

export const Hero = () => <Image _micro={towers} alt="Sandstone towers" />;`}
    </CodeBlock>
    <P>
      If a relative path reaches the component anyway, it stops with an error that says what to
      check.
    </P>

    <H2 id="address">Where the Proxy Finds Your Photos</H2>
    <P>
      The proxy downloads each photo from your site, so the plugin writes your site's address into
      the photo's URL. It gets the address from these settings:
    </P>
    <Table
      wrap
      head={["Setting", "Framework", "What it does"]}
      rows={[
        [
          "`origin`",
          "Next.js",
          "Your site's address. A build needs it. If you set `assetPrefix`, the plugin uses that instead.",
        ],
        ["`site`", "Astro", "The same address, in Astro's own setting."],
        [
          "`devOrigin`",
          "Both",
          "The address of your dev server, as the proxy reaches it. The default is `http://localhost` and the server's port.",
        ],
      ]}
    />
    <P>
      A proxy in Docker can't reach <Code>localhost</Code>, so it needs <Code>devOrigin</Code>.{" "}
      <A href="/install#local">Installation</A> has the settings for each framework.
    </P>

    <H2 id="vite">React with Vite</H2>
    <P>
      The plugin also works for React with Vite. That package isn't on npm yet.{" "}
      <A href={`${repositoryUrl}/tree/main/examples/react`}>The example app</A> shows how to set it
      up.
    </P>
  </>
);

BuildPlugin.getLayout = docsLayout({
  title: "Build Plugin",
  description:
    "The build plugin for Next.js and Astro reads your photos, so an Image needs only a relative src.",
  wide: true,
});

export default BuildPlugin;
