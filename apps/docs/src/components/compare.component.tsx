import React from "react";
import { widthOf } from "../figures/download";
import { formatBytes, type Format } from "../figures/ladder";
import { useFileSizes, type FileSizes } from "../figures/use-file-sizes";
import { useImageLoad } from "../figures/use-image-load";
import { useServedFormat } from "../figures/use-screen";

interface CompareProps {
  /** What the image in `children` was cut from. */
  originalSrc: string;
  children: React.ReactNode;
}

/** An image, and what it cost against downloading its original. */
export default function Compare({ originalSrc, children }: CompareProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  /** What the browser loaded. `currentSrc` is null if the photo failed. */
  const [outcome, setOutcome] = React.useState<{
    originalSrc: string;
    currentSrc: string | null;
  }>();

  useImageLoad(ref, (image, loaded) =>
    setOutcome({ originalSrc, currentSrc: loaded ? image.currentSrc || image.src : null })
  );

  const currentSrc = outcome?.originalSrc === originalSrc ? outcome.currentSrc : undefined;
  const sizes = useFileSizes(originalSrc, currentSrc ?? undefined);

  return (
    <div className="@container overflow-hidden rounded-xl border border-line bg-panel">
      <div ref={ref}>{children}</div>
      {/* tall enough for the numbers before they are in: two lines, or one in a wide card */}
      <div
        className="flex min-h-26 flex-col justify-center px-4 py-4 sm:px-5 @lg:min-h-19"
        aria-live="polite"
      >
        {currentSrc === null ? (
          <p className="text-sm text-muted">The photo did not load.</p>
        ) : (
          <Cost sizes={sizes} currentSrc={currentSrc} />
        )}
      </div>
    </div>
  );
}

function Cost({ sizes, currentSrc }: { sizes: FileSizes; currentSrc?: string }) {
  const format = useServedFormat();
  if (sizes.status !== "measured") {
    return (
      <p className="text-sm text-muted">
        {sizes.status === "failed" ? "The file's size could not be read." : "Measuring the file…"}
      </p>
    );
  }

  const { original, file } = sizes;
  const share = original && file ? file / original : undefined;
  const width = currentSrc ? widthOf(currentSrc) : undefined;

  return (
    <>
      {/* the whole bar is the original */}
      <div className="hatch h-3 border border-line-strong">
        {share !== undefined && (
          <div
            className="h-full min-w-0.5 bg-signal"
            style={{ width: `${Math.min(share, 1) * 100}%` }}
          />
        )}
      </div>
      <dl className="mt-3 flex flex-col gap-1 text-sm @lg:flex-row @lg:justify-between">
        <div className="flex items-baseline gap-2">
          <dt className="text-muted">Downloaded</dt>
          <dd className="font-semibold tabular-nums">{sizeText(file)}</dd>
          {share !== undefined && (
            <dd className="text-muted tabular-nums">{describe(share, width, format)}</dd>
          )}
        </div>
        <div className="flex items-baseline gap-2">
          <dt className="text-muted">Original</dt>
          <dd className="font-semibold tabular-nums">{sizeText(original)}</dd>
        </div>
      </dl>
    </>
  );
}

const sizeText = (bytes: number | undefined) =>
  bytes === undefined ? "size unknown" : formatBytes(bytes);

/** `share` is the file's part of its original. */
function describe(share: number, width: number | undefined, format: Format) {
  if (share >= 1) return "sent as it is";
  const smaller = `${((1 - share) * 100).toFixed(1)}% smaller`;
  return width ? `${width}px ${format.toUpperCase()}, ${smaller}` : smaller;
}
