import React from "react";
import { Segmented } from "../components/controls.component";
import Figure from "../components/figure.component";
import {
  browserNames,
  resultOf,
  screenNames,
  type BrowserName,
  type ScreenName,
  type Tool,
} from "../versus/results";
import { Measure } from "./three-numbers-figure";

/** The recorded load time, photo size and JavaScript of one page made with each tool. */
export default function VersusFigure({ tools }: { tools: readonly Tool[] }) {
  const [screen, setScreen] = React.useState<ScreenName>("Laptop");
  const [browser, setBrowser] = React.useState<BrowserName>("Chromium");
  const results = tools.map(({ recording }) => resultOf(recording, screen, browser));
  const names = tools.map(({ name }) => name);
  const hasScripts = results.some(({ jsKb }) => jsKb > 0);

  return (
    <Figure
      id="numbers"
      title={
        hasScripts
          ? "Compare load time, photo size and JavaScript"
          : "Compare load time and photo size"
      }
      caption={`Shorter is better. Load time is from the page request until the large photo has arrived, at 10 Mbps with 40 ms of latency. WebKit is the engine of Safari.${hasScripts ? " JavaScript is everything the page downloads, its framework included." : ""}`}
    >
      <div className="flex flex-wrap gap-x-6 gap-y-3 border-b border-line px-4 py-3 sm:px-5">
        <Segmented
          label="Screen"
          options={screenNames.map((name) => ({ value: name, label: name }))}
          value={screen}
          onChange={setScreen}
        />
        <Segmented
          label="Browser"
          options={browserNames.map((name) => ({ value: name, label: name }))}
          value={browser}
          onChange={setBrowser}
        />
      </div>
      <Measure
        name="Load time"
        unit="ms"
        tools={names}
        values={results.map(({ ms }) => ms)}
        large
      />
      <div className="grid border-t border-line sm:grid-cols-2 sm:[&>*+*]:border-l max-sm:[&>*+*]:border-t [&>*+*]:border-line">
        <Measure
          name="Large photo"
          unit="KB"
          tools={names}
          values={results.map(({ heroKb }) => Math.round(heroKb))}
        />
        {hasScripts ? (
          <Measure
            name="JavaScript"
            unit="KB"
            tools={names}
            values={results.map(({ jsKb }) => Math.round(jsKb))}
          />
        ) : (
          <Measure
            name="All four photos"
            unit="KB"
            tools={names}
            values={results.map(({ photosKb }) => Math.round(photosKb))}
          />
        )}
      </div>
    </Figure>
  );
}
