import cx from "classnames";
import React from "react";
import { Segmented } from "../components/controls.component";
import Figure, { Steady } from "../components/figure.component";
import Scroll from "../components/scroll.component";
import { browsers, type Browser } from "./browsers";
import { formatBytes, photo, variantBytes, type Format } from "./ladder";

const width = 800;
const formats: Array<{ format: Format; name: string }> = [
  { format: "avif", name: "AVIF" },
  { format: "webp", name: "WebP" },
  { format: "jpeg", name: "JPEG" },
];
const options = browsers.map(({ name }) => ({ value: name, label: name }));
const longest = browsers.reduce((a, b) => (b.accept.length > a.accept.length ? b : a));

/** One URL asked for by different browsers, as the request and the answer on the wire. */
export default function AcceptFigure() {
  const [name, setName] = React.useState(browsers[0].name);
  const browser = browsers.find((browser) => browser.name === name)!;
  const { served } = browser;
  const largest = variantBytes(width, "jpeg");

  return (
    <Figure
      title="Ask for the same URL from"
      controls={
        <Segmented label="Browser" labelHidden options={options} value={name} onChange={setName} />
      }
      caption={`The three files are the ${width}px variants of the docs photo, a ${formatBytes(photo.bytes)} JPEG.`}
    >
      <div className="grid lg:grid-cols-[1.35fr_1fr]">
        <Scroll
          as="pre"
          className="min-w-0 px-4 py-5 text-xs leading-6 font-stretch-[78%] text-muted sm:px-5"
        >
          <Steady longest={<Exchange {...longest} />}>
            <Exchange {...browser} />
          </Steady>
        </Scroll>

        <dl className="flex flex-col justify-center gap-4 border-line px-4 py-5 max-lg:border-t sm:px-5 lg:border-l">
          {formats.map(({ format, name }) => {
            const bytes = variantBytes(width, format);
            const isServed = format === served;
            return (
              <div key={format} className={cx("text-sm", !isServed && "text-muted")}>
                <dt className="flex justify-between">
                  <span className={cx(isServed && "font-semibold")}>{name}</span>
                  <span className={cx("tabular-nums", isServed && "font-semibold")}>
                    {formatBytes(bytes)}
                  </span>
                </dt>
                <dd className="mt-1.5 h-5">
                  <span
                    className={cx(
                      "block h-full border",
                      isServed ? "border-signal bg-signal" : "border-line-strong"
                    )}
                    style={{ width: `${(bytes / largest) * 100}%` }}
                  />
                </dd>
              </div>
            );
          })}
        </dl>
      </div>
    </Figure>
  );
}

const Exchange = ({ accept, served }: Browser) => (
  <>
    <span className="text-ink">GET</span> /cache?image=…&amp;width={width}
    {"\n"}Accept: <AcceptHeader accept={accept} served={served} />
    {"\n\n"}
    <span className="text-ink">200 OK</span>
    {"\n"}Content-Type: <Mark>image/{served}</Mark>
    {"\n"}Content-Length: <span className="text-ink">{variantBytes(width, served)}</span>
    {"\n"}Vary: <span className="text-ink">Accept</span>
    {"\n"}Cache-Control: public, max-age=2592000, …, immutable
  </>
);

const Mark = ({ children }: React.PropsWithChildren) => (
  <span className="bg-signal-soft px-1 text-ink">{children}</span>
);

/** The header with the entry that decided the answer picked out. */
function AcceptHeader({ accept, served }: { accept: string; served: Format }) {
  const [before, after] = accept.split(`image/${served}`);
  if (after === undefined) return <span className="text-ink">{accept}</span>;
  // a line may break after a comma
  const fold = (text: string) =>
    text.split(/(?<=,)/).map((entry, index) => (
      <React.Fragment key={index}>
        {entry}
        <wbr />
      </React.Fragment>
    ));
  return (
    <span className="whitespace-pre-wrap">
      {fold(before)}
      <Mark>image/{served}</Mark>
      {fold(after)}
    </span>
  );
}
