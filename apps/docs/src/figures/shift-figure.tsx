import cx from "classnames";
import React from "react";
import Image from "@micro-image/image";
import { Button } from "../components/controls.component";
import Figure from "../components/figure.component";
import { Code, keepName } from "../components/prose.component";
import { photo } from "./ladder";
import { useElementWidth } from "./use-screen";

/** How long the photo takes to arrive in the replay. */
const loadMs = 1400;

/** One article, twice: the photo pushes the text of the first one down when it arrives. */
export default function ShiftFigure() {
  const [arrived, setArrived] = React.useState(true);

  React.useEffect(() => {
    if (arrived) return;
    const timer = setTimeout(() => setArrived(true), loadMs);
    return () => clearTimeout(timer);
  }, [arrived]);

  return (
    <Figure
      title="Watch the text while the photo loads"
      controls={
        <Button tone="play" onClick={() => setArrived(false)} disabled={!arrived}>
          Load Both Again
        </Button>
      }
      caption={
        <>
          An img with width and height attributes, and <Code>height: auto</Code> in its CSS,
          reserves its box too. micro-image makes them hard to forget: the build reads the shape
          from the file, or TypeScript asks you for it.
        </>
      }
    >
      <div className="grid sm:grid-cols-2">
        <Article name="An img with no width or height" arrived={arrived} reserved={false} />
        <Article
          name="micro-image"
          arrived={arrived}
          reserved
          className="border-line max-sm:border-t sm:border-l"
        />
      </div>
    </Figure>
  );
}

function Article({
  name,
  arrived,
  reserved,
  className,
}: {
  name: string;
  arrived: boolean;
  reserved: boolean;
  className?: string;
}) {
  const text = React.useRef<HTMLParagraphElement>(null);
  /** The photo is as wide as the text, and its height follows. */
  const width = useElementWidth(text);
  const [moved, setMoved] = React.useState(0);

  React.useLayoutEffect(() => {
    const box = text.current?.previousElementSibling as HTMLElement | null;
    if (!text.current || !box) return;
    // with no box, the text starts where the box does
    setMoved(arrived && !reserved ? text.current.offsetTop - box.offsetTop : 0);
  }, [arrived, reserved, width]);

  return (
    <div className={cx("flex flex-col px-5 py-5 sm:px-8", className)}>
      <div className="relative h-96 overflow-hidden">
        <p className="text-lg leading-snug font-semibold">Walking the Towers at Dusk</p>
        <div className={cx("mt-3", !reserved && !arrived && "hidden", reserved && "bg-well")}>
          <div className={cx(!arrived && "invisible")}>
            <Image
              src={photo.src}
              width={16}
              height={9}
              alt=""
              objectFit="cover"
              sizes="(min-width: 640px) 360px, 90vw"
            />
          </div>
        </div>
        <p ref={text} className="mt-3 text-[0.9375rem] leading-relaxed text-muted">
          The sun drops behind the western ridge a little after five. For ten minutes the rock turns
          the colour of brick, and the sand below it goes blue. We had stopped to eat when the
          shadow of the tallest tower reached us.
        </p>
      </div>
      <p className="mt-4 border-t border-line pt-3 text-sm">
        <span className="font-semibold">{keepName(name)}</span>
        <span className="block text-muted tabular-nums">
          {arrived ? `The text moved ${moved} pixels.` : "Loading the photo…"}
        </span>
      </p>
    </div>
  );
}
