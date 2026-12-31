import cx from "classnames";
import React from "react";
import { CopyButton } from "../components/code-block.component";
import { Segmented, Slider } from "../components/controls.component";
import Figure, { Steady } from "../components/figure.component";
import { formatBytes, photo } from "./ladder";
import { useDebounced } from "./use-debounced";
import { useFileSizes } from "./use-file-sizes";
import { useImageLoad } from "./use-image-load";
import { useServedFormat } from "./use-screen";

const proxyUrl = process.env.NEXT_PUBLIC_IMAGE_PROXY_URL ?? "";

const qualities = [
  { value: "", label: "Not set" },
  { value: "10", label: "10" },
  { value: "50", label: "50" },
  { value: "90", label: "90" },
];

const formats = [
  { value: "", label: "Not set" },
  { value: "avif", label: "avif" },
  { value: "webp", label: "webp" },
  { value: "jpeg", label: "jpeg" },
  { value: "png", label: "png" },
];

const blurs = [
  { value: "", label: "Not set" },
  { value: "5", label: "5" },
  { value: "25", label: "25" },
];

const image = { name: "image", value: encodeURIComponent(photo.src) };
/** Every parameter at its longest. */
const longest = [
  image,
  { name: "width", value: "1600" },
  { name: "quality", value: "50" },
  { name: "format", value: "avif" },
  { name: "blur", value: "25" },
];

/** A proxy URL put together one parameter at a time, with the file it answers with. */
export default function UrlFigure() {
  const [width, setWidth] = React.useState(400);
  const [quality, setQuality] = React.useState("");
  const [format, setFormat] = React.useState("");
  const [blur, setBlur] = React.useState("");

  const parametersAt = (atWidth: number) =>
    [
      image,
      { name: "width", value: String(atWidth) },
      { name: "quality", value: quality },
      { name: "format", value: format },
      { name: "blur", value: blur },
    ].filter(({ value }) => value);
  const urlAt = (atWidth: number) =>
    `${proxyUrl}?${parametersAt(atWidth)
      .map(({ name, value }) => `${name}=${value}`)
      .join("&")}`;

  const parameters = parametersAt(width);
  const url = urlAt(width);
  // only the slider passes through values nobody asked for, so the buttons don't wait
  const settledUrl = urlAt(useDebounced(width));
  const canvas = React.useRef<HTMLDivElement>(null);
  /** The last answer. Its photo is null if it did not load. */
  const [answer, setAnswer] = React.useState<{
    url: string;
    photo: { width: number; height: number } | null;
  }>();
  useImageLoad(canvas, (image, loaded) =>
    setAnswer({
      url: settledUrl,
      photo: loaded ? { width: image.naturalWidth, height: image.naturalHeight } : null,
    })
  );
  const sizes = useFileSizes(photo.src, settledUrl);
  const served = useServedFormat();
  const current = answer?.url === url ? answer.photo : undefined;

  return (
    <Figure
      title="Put a URL together"
      caption="The files come from the live proxy. A photo is much larger as a PNG, because PNG compression is lossless."
    >
      <div
        data-code
        className="flex items-start gap-2 border-b border-line py-3.5 pr-2 pl-4 sm:pl-5"
      >
        <pre className="min-w-0 grow py-1 text-xs leading-6 font-stretch-[78%] whitespace-pre-wrap text-muted [overflow-wrap:anywhere]">
          <Steady longest={<Address parameters={longest} />}>
            <code>
              <Address parameters={parameters} />
            </code>
          </Steady>
        </pre>
        <CopyButton />
      </div>

      <div className="grid lg:grid-cols-[1fr_1.25fr]">
        <div className="flex min-w-0 flex-col gap-4 px-4 py-5 sm:px-5">
          <Slider
            label="width"
            value={width}
            min={50}
            max={1600}
            step={50}
            onChange={setWidth}
            format={(value) => `${value} px`}
          />
          <Segmented
            label="quality"
            labelClassName="w-13 max-sm:w-full"
            options={qualities}
            value={quality}
            onChange={setQuality}
          />
          <Segmented
            label="format"
            labelClassName="w-13 max-sm:w-full"
            options={formats}
            value={format}
            onChange={setFormat}
          />
          <Segmented
            label="blur"
            labelClassName="w-13 max-sm:w-full"
            options={blurs}
            value={blur}
            onChange={setBlur}
          />
        </div>

        <div className="flex min-w-0 flex-col border-line max-lg:border-t lg:border-l">
          <div
            ref={canvas}
            className="dotted flex h-72 items-center justify-center overflow-hidden bg-well sm:h-80"
          >
            {/* a plain img: this is the proxy with no component in front of it */}
            <img
              src={settledUrl}
              alt="Sandstone towers in a desert, as the proxy returns them"
              className="max-w-none shrink-0"
              style={{ width }}
            />
          </div>
          <p
            className="border-t border-line px-4 py-3 text-sm text-muted tabular-nums sm:px-5"
            aria-live="polite"
          >
            {current === null ? (
              "The photo did not load."
            ) : current === undefined || sizes.status === "measuring" ? (
              "Asking the proxy…"
            ) : sizes.status === "failed" || !sizes.file ? (
              "The file's size could not be read."
            ) : (
              <>
                <span className="font-semibold text-ink">{formatBytes(sizes.file)}</span>,{" "}
                {current.width}×{current.height}, image/{format || served}
              </>
            )}
          </p>
        </div>
      </div>
    </Figure>
  );
}

const Address = ({ parameters }: { parameters: ReadonlyArray<typeof image> }) => (
  <>
    {proxyUrl}
    {parameters.map(({ name, value }, index) => (
      <React.Fragment key={name}>
        {index === 0 ? "?" : "&"}
        {name}=<span className={cx("text-ink", name !== "image" && "bg-signal-soft")}>{value}</span>
      </React.Fragment>
    ))}
  </>
);
