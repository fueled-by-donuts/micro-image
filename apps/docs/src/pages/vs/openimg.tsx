import type { PageWithLayout } from "../_app";
import CodeBlock from "../../components/code-block.component";
import { A, Code, H2, List, P, PageHeader } from "../../components/prose.component";
import VersusFigure from "../../figures/versus-figure";
import VersusLiveFigure from "../../figures/versus-live-figure";
import docsLayout, { type Sections } from "../../layouts/docs";
import { aboutScores, EveryNumber, Method } from "../../versus/parts";
import { wordsOf, type Tool } from "../../versus/results";

const tools: readonly Tool[] = [
  { name: "micro-image", recording: "micro-image" },
  { name: "openimg, sized for the page", recording: "openimg-sized" },
  { name: "openimg", recording: "openimg" },
];
const own = wordsOf("micro-image");
const sized = wordsOf("openimg-sized");
const openimg = wordsOf("openimg");

const sections = {
  live: "Load the Pages Yourself",
  size: "micro-image Sizes the Photo to Its Box",
  code: "What You Write",
  choose: "When to Use openimg",
  method: "How This Was Measured",
} satisfies Sections;

const Openimg: PageWithLayout = () => (
  <>
    <PageHeader title="micro-image vs openimg">
      <p>
        On a phone, micro-image loads the large photo in {own.ms("Phone")}. openimg takes{" "}
        {openimg.ms("Phone")} when it is given the photo&apos;s own size, as its docs say to, and{" "}
        {sized.ms("Phone")} when it is given a size that fits the page. On a laptop, micro-image
        takes {own.ms()}, against {openimg.ms()} and {sized.ms()}.
      </p>
      <p>
        micro-image picks a file for the box the photo is in. openimg picks one for the width of the
        window. Both make the photos on a server you run: micro-image in a container, and openimg
        inside your own Node or Bun server.
      </p>
    </PageHeader>
    <VersusFigure tools={tools} />
    <EveryNumber tools={tools} />

    <H2 id="live">{sections.live}</H2>
    <P>
      The pages are the same React app, built with Vite. The button loads them in your own browser.
      The openimg page with the photo&apos;s own size downloads up to 1.5 MB.
    </P>
    <VersusLiveFigure tools={tools} />

    <H2 id="size">{sections.size}</H2>
    <P>
      The original photo is 5272px wide. openimg offers a file at each of its breakpoints up to
      1536px, and one at the width you give it. Its <Code>sizes</Code> says the photo is as wide as
      the breakpoint, or as that width when the window is wider than 1536px. On our three screens,
      that leads the browser to the 5272px file, at {openimg.kb()}. micro-image&apos;s file is{" "}
      {own.kb("Phone")} on the phone and {own.kb()} on the laptop.
    </P>
    <P>
      Setting <Code>width</Code> to 1536, twice the photo&apos;s width on the page, brings
      openimg&apos;s file down to {sized.kb()} on every screen. On the laptop, that is smaller than
      micro-image&apos;s, and it loads slightly sooner in Chromium and Firefox. On the phone and the
      desktop, micro-image downloads less and loads sooner, because it picks a narrower file there.
    </P>
    <P>
      {aboutScores} On the laptop, micro-image&apos;s file scores {own.score()} and openimg&apos;s
      1536px file {sized.score()}.
    </P>

    <H2 id="code">{sections.code}</H2>
    <div className="my-6 flex flex-col gap-4">
      <CodeBlock title="With micro-image" language="tsx">
        {`<Image src="https://example.com/towers.jpg" alt="Sandstone towers" width={4} height={3} />`}
      </CodeBlock>
      <CodeBlock title="With openimg" language="tsx">
        {`<Img src="/towers.jpg" alt="Sandstone towers" width={492} height={368} />`}
      </CodeBlock>
    </div>
    <P>
      micro-image takes <Code>width</Code> and <Code>height</Code> as proportions only. In openimg,{" "}
      <Code>width</Code> is also the widest file it makes.
    </P>

    <H2 id="choose">{sections.choose}</H2>
    <List>
      <li>
        You have a Node or Bun server, such as a React Router app, and want to add images to it
        without a second container.
      </li>
      <li>
        You want to change how photos are made in your own code, with sharp. micro-image&apos;s
        proxy has a fixed set of options.
      </li>
      <li>
        You want a blurred preview for any photo. micro-image only shows one behind an eager photo
        that has no <Code>sizes</Code>, and it needs the build plugin.
      </li>
    </List>
    <P>
      If you use openimg, set <Code>width</Code> to about twice the photo&apos;s widest size on the
      page. To switch, <A href="/install#react-vite">add micro-image to a Vite app</A>.
    </P>

    <Method id="method" title={sections.method}>
      <li>
        micro-image: a build from just before 0.0.10, which loads the large photo the same way, with
        the proxy&apos;s defaults at the time, AVIF at quality 50. The large photo is{" "}
        <Code>loading=&quot;eager&quot;</Code>.
      </li>
      <li>
        openimg: 1.1.1 with its default breakpoints and its own Node handler, and{" "}
        <Code>isAboveFold</Code> on the large photo. One page has <Code>width</Code> set to the
        originals&apos; 5272px and 2636px, and the other to 1536px and 738px. openimg writes{" "}
        <Code>sizes</Code> itself, so it did not get ours.
      </li>
    </Method>
  </>
);

Openimg.getLayout = docsLayout({
  title: "openimg Alternative, Benchmarked",
  description:
    "micro-image vs openimg: how each one picks a file for the screen, with load time and photo size in three browsers, and every page running live.",
  sections,
  wide: true,
});

export default Openimg;
