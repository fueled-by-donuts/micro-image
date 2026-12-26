/**
 * The page the window figure lays out: a photo in a grid that has one, two or
 * three columns, with a sidebar on wide windows. The widths here are what the
 * figure's own CSS produces, so the chart and the drawing agree.
 */

export const narrowest = 320;
export const widest = 1440;

interface Range {
  /** The window width this layout starts at. */
  from: number;
  /** Its clause in a hand-written `sizes`. */
  sizes: string;
  boxWidth: (windowWidth: number) => number;
}

/** Widest first, the order `sizes` is written in. */
export const ranges: readonly Range[] = [
  {
    from: 1024,
    // 2 × 32 padding, a 240 sidebar with a 32 gap, then three columns with two 24 gaps
    sizes: "(min-width: 1024px) calc((100vw - 384px) / 3)",
    boxWidth: (windowWidth) => (windowWidth - 384) / 3,
  },
  {
    from: 640,
    // 2 × 24 padding, then two columns with a 16 gap
    sizes: "(min-width: 640px) calc((100vw - 64px) / 2)",
    boxWidth: (windowWidth) => (windowWidth - 64) / 2,
  },
  {
    from: narrowest,
    // 2 × 16 padding
    sizes: "calc(100vw - 32px)",
    boxWidth: (windowWidth) => windowWidth - 32,
  },
];

export function rangeAt(windowWidth: number): Range {
  return ranges.find((range) => windowWidth >= range.from) ?? ranges.at(-1)!;
}

export function boxWidthAt(windowWidth: number): number {
  return rangeAt(windowWidth).boxWidth(windowWidth);
}
