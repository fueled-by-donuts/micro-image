import React from "react";
import Image from "@micro-image/image";
import { Highlighted } from "../components/code-block.component";
import { Button } from "../components/controls.component";
import Figure from "../components/figure.component";
import { Code } from "../components/prose.component";
import Scroll from "../components/scroll.component";
import { photo } from "./ladder";
import { useImageLoad } from "./use-image-load";

const written = `import Image from "@micro-image/next";

export const Hero = () => (
  <Image src="./towers.jpg" alt="Sandstone towers" />
);`;

const built = `import _micro from "./towers.jpg?micro";
import Image from "@micro-image/next";

export const Hero = () => (
  <Image _micro={_micro} alt="Sandstone towers" />
);`;

/** What the plugin changes in a file, and what the import it adds holds. */
export default function PluginFigure() {
  /** False for a moment after "Load It Again", which leaves the placeholder on its own. */
  const [showPhoto, setShowPhoto] = React.useState(true);
  const canvas = React.useRef<HTMLDivElement>(null);
  const [failed, setFailed] = React.useState(false);
  useImageLoad(canvas, (_image, loaded) => setFailed(!loaded));

  React.useEffect(() => {
    if (showPhoto) return;
    const timer = setTimeout(() => setShowPhoto(true), 1500);
    return () => clearTimeout(timer);
  }, [showPhoto]);

  const placeholderBytes = Math.round((photo.placeholder.split(",")[1].length * 3) / 4);

  return (
    <Figure
      title="One element, before and after the build"
      caption={
        <>
          The plugin reads the photo from your disk while it builds, and the page still gets the
          photo from the proxy. The placeholder is for an eager image with no <Code>sizes</Code>,
          which waits until micro-image has measured its box.
        </>
      }
    >
      <div className="grid lg:grid-cols-2">
        <Listing title="What you write" code={written} />
        <Listing
          title="What the plugin turns it into"
          code={built}
          className="border-line max-lg:border-t lg:border-l"
        />
      </div>
      <div className="grid border-t border-line lg:grid-cols-2">
        <div className="px-4 py-5 text-sm sm:px-5">
          <p className="text-muted">What the import holds</p>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 gap-y-3">
            <Field name="src">the photo's URL on your site</Field>
            <Field name="width">
              {photo.width}, so no file wider than the photo is ever asked for
            </Field>
            <Field name="height">{photo.height}, so the box has the right shape</Field>
            <Field name="placeholder">
              the photo at 16 pixels wide, {placeholderBytes} bytes, inside the HTML
            </Field>
          </dl>
        </div>
        <div className="border-line max-lg:border-t lg:border-l">
          <div className="relative overflow-hidden">
            <img
              src={photo.placeholder}
              alt=""
              className="absolute inset-0 size-full scale-105 object-cover"
            />
            <div
              ref={canvas}
              className="relative transition-opacity duration-200 ease-out"
              style={{ opacity: showPhoto ? 1 : 0 }}
            >
              <Image
                src={photo.src}
                width={16}
                height={9}
                alt="Sandstone towers in a desert"
                objectFit="cover"
              />
            </div>
          </div>
          <div className="flex items-center justify-between gap-4 border-t border-line px-4 py-3 sm:px-5">
            {/* on a phone it can take two lines, which are no taller than the button */}
            <p className="text-sm leading-tight text-muted" aria-live="polite">
              {failed
                ? "The photo did not load."
                : showPhoto
                  ? "The photo has arrived."
                  : "The placeholder, while the photo loads."}
            </p>
            <Button tone="play" onClick={() => setShowPhoto(false)} disabled={!showPhoto}>
              Load It Again
            </Button>
          </div>
        </div>
      </div>
    </Figure>
  );
}

function Listing({ title, code, className }: { title: string; code: string; className?: string }) {
  return (
    <div className={className}>
      <p className="px-4 pt-4 text-[0.8125rem] text-muted sm:px-5">{title}</p>
      <Scroll as="pre" className="px-4 pt-2 pb-5 text-[0.8125rem] leading-6 sm:px-5">
        <code className="font-stretch-[78%]">
          <Highlighted code={code} language="tsx" />
        </code>
      </Scroll>
    </div>
  );
}

const Field = ({ name, children }: React.PropsWithChildren<{ name: string }>) => (
  <>
    <dt className="font-mono text-[0.8125rem] font-stretch-[80%]">{name}</dt>
    <dd className="text-muted">{children}</dd>
  </>
);
