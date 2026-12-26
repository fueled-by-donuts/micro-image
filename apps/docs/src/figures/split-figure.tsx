import cx from "classnames";
import React from "react";
import Image from "@micro-image/image";
import Figure from "../components/figure.component";
import ResizeHandle from "../components/resize-handle.component";
import { formatBytes, photo, variantBytes } from "./ladder";
import { useElementWidth } from "./use-screen";

const width = 800;

/** A tag and its margin, in px. With the line closer than that, the tag is on the other format. */
const tagRoom = 130;

/** The same photo in two formats, split by a line the reader drags. */
export default function SplitFigure() {
  const canvas = React.useRef<HTMLDivElement>(null);
  const canvasWidth = useElementWidth(canvas);
  const [share, setShare] = React.useState(0.5);

  const variant = (format: "jpeg" | "avif") => (
    <Image
      src={photo.src}
      width={16}
      height={9}
      alt=""
      objectFit="cover"
      sizes={`${width}px`}
      generatorOptions={{ format }}
    />
  );

  return (
    <Figure
      title="Drag the line to compare the JPEG and the AVIF"
      caption="Both are cut from the same original by the live proxy at its default quality, 75 for JPEG and 50 for AVIF. On a dense screen your browser loads a wider file than 800px of each."
    >
      <div ref={canvas} className="relative">
        {variant("avif")}
        <div
          className="absolute inset-0"
          style={{ clipPath: `inset(0 ${(1 - share) * 100}% 0 0)` }}
        >
          {variant("jpeg")}
        </div>
        <Tag
          side="left"
          name="JPEG"
          bytes={variantBytes(width, "jpeg")}
          covered={canvasWidth > 0 && canvasWidth * share < tagRoom}
        />
        <Tag
          side="right"
          name="AVIF"
          bytes={variantBytes(width, "avif")}
          covered={canvasWidth > 0 && canvasWidth * (1 - share) < tagRoom}
        />
        <div className="absolute inset-y-0 left-0" style={{ width: `${share * 100}%` }}>
          <span className="absolute inset-y-0 right-0 w-0.5 translate-x-1/2 bg-signal" />
          <ResizeHandle
            label="Where the JPEG ends and the AVIF begins"
            value={canvasWidth * share}
            min={0}
            max={canvasWidth}
            onChange={(next) => setShare(next / canvasWidth)}
          />
        </div>
      </div>
    </Figure>
  );
}

interface TagProps {
  side: "left" | "right";
  name: string;
  bytes: number;
  covered: boolean;
}

function Tag({ side, name, bytes, covered }: TagProps) {
  return (
    <p
      className={cx(
        "absolute bottom-3 bg-panel px-3 py-1.5 text-sm tabular-nums transition-opacity duration-150",
        covered && "opacity-0"
      )}
      style={{ [side]: "0.75rem" }}
    >
      <span className="font-semibold">{name}</span> {formatBytes(bytes)}
    </p>
  );
}
