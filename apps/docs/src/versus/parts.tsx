import React from "react";
import { A, Code, Fold, H2, List, P, Table, TableTitle } from "../components/prose.component";
import { repositoryUrl } from "../layouts/nav";
import {
  browserNames,
  browsers,
  proxies,
  qualityOf,
  resultOf,
  screenNames,
  type Recording,
  type Tool,
} from "./results";

/** Every recorded number behind the figure at the top of a vs page. */
export function EveryNumber({ tools }: { tools: readonly Tool[] }) {
  const names = tools.map(({ name }) => name);
  const cells = (read: (recording: Recording) => string) =>
    tools.map(({ recording }) => read(recording));
  const hasScripts = tools.some(({ recording }) => resultOf(recording).jsKb > 0);
  return (
    <>
      <P>
        micro-image&apos;s photos here are AVIF at quality 50, its default when they were recorded.
        The default is now 56, so its files are about a quarter larger than these, and they score
        about 5 points higher on SSIMULACRA2. The load times will change too, and they haven&apos;t
        been measured again yet.
      </P>
      <Fold title="See Every Number as a Table">
        <TableTitle>Until the large photo has arrived: the median, and the range</TableTitle>
        <Table
          head={["Browser and screen", ...names]}
          rows={browserNames.flatMap((browser) =>
            screenNames.map((screen) => [
              `${browser}, ${screen.toLowerCase()}`,
              ...cells((recording) => {
                const { ms, min, max } = resultOf(recording, screen, browser);
                return `${ms} ms (${min}–${max})`;
              }),
            ])
          )}
        />
        <TableTitle>The large photo: its size, its width, and its SSIMULACRA2 score</TableTitle>
        <Table
          head={["Screen", ...names]}
          rows={screenNames.map((screen) => [
            screen,
            ...cells((recording) => {
              const { width, score } = qualityOf(recording, screen);
              return `${resultOf(recording, screen).heroKb} KB, ${width}px, ${score.toFixed(1)}`;
            }),
          ])}
        />
        <TableTitle>
          {hasScripts ? "All four photos, and all JavaScript after gzip" : "All four photos"}
        </TableTitle>
        <Table
          head={["Download", ...names]}
          rows={[
            ...screenNames.map((screen) => [
              `Photos, ${screen.toLowerCase()}`,
              ...cells((recording) => `${resultOf(recording, screen).photosKb} KB`),
            ]),
            ...(hasScripts
              ? [["JavaScript", ...cells((recording) => `${resultOf(recording).jsKb} KB`)]]
              : []),
          ]}
        />
      </Fold>
    </>
  );
}

/** What SSIMULACRA2 is, in the sentence before a page's first score. */
export const aboutScores =
  "SSIMULACRA2 rates how close a file is to the original photo. Its scores go up to 100, and higher is better.";

/** How the numbers were made. `children` is a list of the settings of this page's tools. */
export function Method({
  id,
  title,
  children,
}: React.PropsWithChildren<{ id: string; title: string }>) {
  const versions = browserNames
    .map((name) => `${name} ${browsers[name].browser.split(" ")[1]}`)
    .join(", ");
  return (
    <>
      <H2 id={id}>{title}</H2>
      <P>
        Every tool built the same page, with one large photo and three small ones, from the same
        originals. Every tool got the same <Code>sizes</Code> where it accepts them. The settings
        that matter:
      </P>
      <List>{children}</List>
      <P>
        The load times are the median of {browsers.Chromium.runs} loads in each browser ({versions}
        ), over HTTP/2 at 10 Mbps with 40 ms of latency. One server sent all the pages from memory,
        so the numbers leave out how long each tool takes to make a photo. The phone is 375px wide
        with 3 device pixels to a CSS pixel, the laptop 1280px with 2, and the desktop 1920px with
        1. It is one photo on one machine, so expect other numbers on your site.
      </P>
      <P>
        The pages, the recorded files and the scripts are{" "}
        <A href={`${repositoryUrl}/tree/main/apps/docs/versus`}>in the repository</A>, and{" "}
        <A href={`${repositoryUrl}/tree/main/docs/research/2026-12-31-rival-image-tools`}>
          the research notes
        </A>{" "}
        compare more tools. If a setting is unfair to a tool, open an issue and we will run it
        again.
      </P>
    </>
  );
}

type Server = keyof typeof proxies.peakMb;

const jobs = [
  ["srcset", "19 widths of one 5272px photo"],
  ["/camera.jpg 1200", "A 5272px photo to 1200px"],
  ["/small.jpg 400", "A 1600px photo to 400px"],
] as const;
const formats = [
  ["avif", "AVIF"],
  ["webp", "WebP"],
  ["jpeg", "JPEG"],
] as const;

type Job = keyof typeof proxies.cpu;

/** The rival's CPU for a job as a multiple of micro-image's, such as 2.4×. */
export const times = (rival: Server, job: Job) =>
  `${(proxies.cpu[job][rival].ms / proxies.cpu[job]["micro-image"].ms).toFixed(1)}×`;

/** What the two servers spend to make a photo they have not made before. */
export function ServerCosts({ rival }: { rival: Server }) {
  return jobs.map(([key, job]) => (
    <React.Fragment key={key}>
      <TableTitle>{job}: CPU per image, and the size of the file</TableTitle>
      <Table
        head={["Format", `${rival} CPU`, "micro-image file", `${rival} file`]}
        rows={formats.map(([format, name]) => {
          const row = proxies.cpu[`${key} ${format}`];
          return [
            name,
            `${times(rival, `${key} ${format}`)} ours`,
            `${row["micro-image"].kb} KB`,
            `${row[rival].kb} KB`,
          ];
        })}
      />
    </React.Fragment>
  ));
}

/** How the servers' CPU was measured, for the method of an image server's page. */
export const ServerMethod = () => (
  <li>
    CPU: both servers ran on the same three cores of an Intel i9-13900KS, with 3 requests at a time.
    Every request was for a photo the server had not seen. Quality was 50 for AVIF and 75 for WebP
    and JPEG, and AVIF speed was 6 on every server that has the setting. The servers took turns, and
    each number comes from the median of {proxies.rounds} rounds. The machine was busy with another
    job, which slows every server, so the table shows ratios and no times.
  </li>
);
