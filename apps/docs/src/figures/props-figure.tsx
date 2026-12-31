import React from "react";
import Image from "@micro-image/image";
import { Highlighted } from "../components/code-block.component";
import { Segmented } from "../components/controls.component";
import Figure from "../components/figure.component";
import ResizeHandle from "../components/resize-handle.component";
import Scroll from "../components/scroll.component";
import { widthOf } from "./download";
import { formatBytes, photo, roundUp } from "./ladder";
import { useFileSizes } from "./use-file-sizes";
import { useImageLoad } from "./use-image-load";
import { useElementWidth, useServedFormat } from "./use-screen";

const shapes = [
  { value: "3:2", label: "3 : 2" },
  { value: "1:1", label: "1 : 1" },
  { value: "21:9", label: "21 : 9" },
] as const;

const fits = [
  { value: "none", label: "none" },
  { value: "cover", label: "cover" },
  { value: "contain", label: "contain" },
] as const;

const loadings = [
  { value: "lazy", label: "lazy" },
  { value: "eager", label: "eager" },
] as const;

const qualities = [
  { value: 0, label: "Default" },
  { value: 10, label: "10" },
  { value: 30, label: "30" },
  { value: 90, label: "90" },
];

const formats = [
  { value: "", label: "Default" },
  { value: "avif", label: "avif" },
  { value: "webp", label: "webp" },
  { value: "jpeg", label: "jpeg" },
];

const blurs = [
  { value: 0, label: "Default" },
  { value: 10, label: "10" },
  { value: 40, label: "40" },
];

const smallestBox = 120;

/** The real component with its props on switches, and the JSX that does the same. */
export default function PropsFigure() {
  const [shape, setShape] = React.useState<(typeof shapes)[number]["value"]>("3:2");
  const [objectFit, setObjectFit] = React.useState<(typeof fits)[number]["value"]>("cover");
  const [loading, setLoading] = React.useState<(typeof loadings)[number]["value"]>("lazy");
  const [quality, setQuality] = React.useState(0);
  const [format, setFormat] = React.useState("");
  const [blur, setBlur] = React.useState(0);

  const canvas = React.useRef<HTMLDivElement>(null);
  const canvasWidth = useElementWidth(canvas);
  const [share, setShare] = React.useState(0.7);

  // the browser never swaps a file for a narrower one, so a new option starts over
  const options = `${quality} ${format} ${blur} ${loading}`;
  /** What the browser loaded last. `currentSrc` is null if the photo failed. */
  const [answer, setAnswer] = React.useState<{ options: string; currentSrc: string | null }>();
  useImageLoad(canvas, (image, loaded) =>
    setAnswer({ options, currentSrc: loaded ? image.currentSrc : null })
  );
  const currentSrc = answer?.options === options ? answer.currentSrc : undefined;
  const sizes = useFileSizes(photo.src, currentSrc ?? undefined);
  const served = useServedFormat();

  // an eager photo loads before the layout, so it needs its width written down
  const boxWidth = Math.max(smallestBox, canvasWidth * share);
  const writtenSizes = loading === "eager" ? `${roundUp(boxWidth)}px` : undefined;

  const [width, height] = shape.split(":").map(Number);
  const generatorOptions = {
    ...(quality > 0 && { quality }),
    ...(format && { format }),
    ...(blur > 0 && { blur }),
  };

  const code = [
    "<Image",
    `  src="https://example.com/towers.jpg"`,
    `  alt="Sandstone towers in a desert"`,
    `  width={${width}}`,
    `  height={${height}}`,
    objectFit !== "none" && `  objectFit="${objectFit}"`,
    loading !== "lazy" && `  loading="${loading}"`,
    writtenSizes && `  sizes="${writtenSizes}"`,
    Object.keys(generatorOptions).length > 0 &&
      `  generatorOptions={{ ${Object.entries(generatorOptions)
        .map(([name, value]) => `${name}: ${JSON.stringify(value)}`)
        .join(", ")} }}`,
    "/>",
  ]
    .filter(Boolean)
    .join("\n");

  return (
    <Figure
      title="Change the props, or drag the photo's edge"
      caption="The files come from the live proxy. If your browser already has a wider file, it keeps that one when you make the photo smaller."
    >
      <div className="grid lg:grid-cols-[1fr_1fr]">
        <div className="flex flex-col justify-between gap-6 px-4 py-5 sm:px-5">
          <div ref={canvas}>
            <div className="relative" style={{ width: `${share * 100}%`, minWidth: smallestBox }}>
              <div className="bg-well">
                <Image
                  key={options}
                  src={photo.src}
                  width={width}
                  height={height}
                  alt="Sandstone towers in a desert"
                  objectFit={objectFit}
                  loading={loading}
                  sizes={writtenSizes}
                  generatorOptions={generatorOptions}
                />
              </div>
              <ResizeHandle
                label="Width of the photo"
                value={boxWidth}
                min={smallestBox}
                max={canvasWidth || smallestBox}
                onChange={(next) => setShare(next / canvasWidth)}
              />
            </div>
          </div>
          {/* on a phone the answer takes two lines, and "Loading" only one */}
          <p className="text-sm text-muted tabular-nums max-sm:min-h-10" aria-live="polite">
            {currentSrc === null ? (
              "The photo did not load."
            ) : currentSrc === undefined || sizes.status === "measuring" ? (
              "Loading the photo…"
            ) : sizes.status === "failed" || !sizes.file ? (
              "The file's size could not be read."
            ) : (
              <>
                Your browser downloaded{" "}
                <span className="font-semibold text-ink">{formatBytes(sizes.file)}</span>: the{" "}
                {widthOf(currentSrc)}px file, as {(format || served).toUpperCase()}.
              </>
            )}
          </p>
        </div>

        <div className="flex flex-col gap-3 border-line px-4 py-5 max-lg:border-t sm:px-5 lg:border-l">
          <Row name="width, height">
            <Segmented
              label="Shape"
              labelHidden
              options={shapes}
              value={shape}
              onChange={setShape}
            />
          </Row>
          <Row name="objectFit">
            <Segmented
              label="objectFit"
              labelHidden
              options={fits}
              value={objectFit}
              onChange={setObjectFit}
            />
          </Row>
          <Row name="loading">
            <Segmented
              label="loading"
              labelHidden
              options={loadings}
              value={loading}
              onChange={setLoading}
            />
          </Row>
          <Row name="quality">
            <Segmented
              label="quality"
              labelHidden
              options={qualities}
              value={quality}
              onChange={setQuality}
            />
          </Row>
          <Row name="format">
            <Segmented
              label="format"
              labelHidden
              options={formats}
              value={format}
              onChange={setFormat}
            />
          </Row>
          <Row name="blur">
            <Segmented label="blur" labelHidden options={blurs} value={blur} onChange={setBlur} />
          </Row>
        </div>
      </div>
      <Scroll
        as="pre"
        // tall enough for every prop at once, which is nine lines
        className="min-h-[calc(9lh+2rem+1px)] border-t border-line px-4 py-4 text-[0.8125rem] leading-6 sm:px-5"
      >
        <code className="font-stretch-[80%]">
          <Highlighted code={code} language="tsx" />
        </code>
      </Scroll>
    </Figure>
  );
}

const Row = ({ name, children }: React.PropsWithChildren<{ name: string }>) => (
  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
    <span className="font-mono text-[0.8125rem] font-stretch-[80%]">{name}</span>
    {children}
  </div>
);
