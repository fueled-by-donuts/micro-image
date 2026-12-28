import cx from "classnames";
import React from "react";
import { Segmented } from "../components/controls.component";
import Figure from "../components/figure.component";
import { keepName } from "../components/prose.component";
import { layouts, rivals, screens, strategies } from "./benchmark";
import { LayoutName } from "./contact-sheet-figure";

type Strategy = (typeof strategies)[number];

/** The end of the axis, in milliseconds. */
const longest = 800;
const at = (ms: number) => `${((ms / longest) * 100).toFixed(2)}%`;

const verdict = (lead: number) =>
  lead === 0 ? "Same time" : `${Math.abs(lead)} ms ${lead > 0 ? "faster" : "slower"}`;

/** Every load time in the benchmark on one axis: earlier is further left. */
export default function AllTimesFigure() {
  const [rival, setRival] = React.useState<Strategy>("next/image");

  return (
    <Figure
      id="all-times"
      title="H. When the photo has loaded, in all twelve tests"
      controls={
        <Segmented
          label="Compared with"
          labelHidden
          paired
          options={rivals.map((name) => ({ value: name, label: name }))}
          value={rival}
          onChange={setRival}
        />
      }
      caption="Further left is faster. Measured in Chromium at 10 Mbps with 40 ms of latency."
    >
      <ul className="flex gap-x-4 border-b border-line px-4 py-3 text-sm sm:px-5">
        <Key className="bg-signal">micro-image</Key>
        <Key className="bg-muted">{rival}</Key>
      </ul>
      {screens.map((screen) => (
        <section key={screen.name} className="border-b border-line px-4 py-4 sm:px-5">
          <p className="mb-2 font-semibold">{screen.name}</p>
          <ul aria-label={screen.name}>
            {layouts.map((layout, column) => {
              const ms = (name: Strategy) => screen.ms[strategies.indexOf(name)][column];
              const own = ms("micro-image");
              const other = ms(rival);
              return (
                <li
                  key={layout}
                  className="grid grid-cols-[1fr_auto] items-center gap-x-5 py-1.5 text-sm sm:grid-cols-[9.5rem_1fr_7.5rem]"
                >
                  <LayoutName layout={layout} />
                  <span className="text-right font-medium tabular-nums sm:order-last">
                    {verdict(other - own)}
                  </span>
                  <span className="relative block h-7 max-sm:col-span-2">
                    <span aria-hidden="true" className="absolute inset-x-0 top-1/2 h-px bg-line" />
                    <span
                      aria-hidden="true"
                      className={cx(
                        "absolute top-1/2 h-1 -translate-y-1/2 transition-[left,right] duration-300 ease-out motion-reduce:transition-none",
                        own < other ? "bg-signal" : "bg-muted"
                      )}
                      style={{
                        left: at(Math.min(own, other)),
                        right: `calc(100% - ${at(Math.max(own, other))})`,
                      }}
                    />
                    <Dot name={rival} ms={other} className="bg-muted" />
                    <Dot name="micro-image" ms={own} className="bg-signal" />
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <div
        aria-hidden="true"
        className="px-4 py-3 text-[0.8125rem] text-muted sm:px-5 sm:pr-[10rem] sm:pl-[12rem]"
      >
        <div className="flex justify-between tabular-nums">
          {[0, 200, 400, 600, 800].map((ms) => (
            <span
              key={ms}
              className="flex w-0 justify-center whitespace-nowrap first:justify-start last:justify-end"
            >
              {ms} ms
            </span>
          ))}
        </div>
      </div>
    </Figure>
  );
}

const Dot = ({ name, ms, className }: { name: string; ms: number; className: string }) => (
  <span
    data-ms={ms}
    className={cx(
      "absolute top-1/2 size-3.5 -translate-1/2 rounded-full transition-[left] duration-300 ease-out motion-reduce:transition-none",
      className
    )}
    style={{ left: at(ms) }}
    title={`${name}: ${ms} ms`}
  >
    <span className="sr-only">
      {name}: {ms} ms.{" "}
    </span>
  </span>
);

/** A dot and the tool it stands for. */
export const Key = ({ className, children }: { className: string; children: string }) => (
  <li className="flex items-center gap-2">
    <span aria-hidden="true" className={cx("size-3 shrink-0 rounded-full", className)} />
    <span>{keepName(children)}</span>
  </li>
);
