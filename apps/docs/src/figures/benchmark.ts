/**
 * What one eager image cost in the browser benchmark, for each way of writing it, when
 * every one of them is told how wide its box is. The comparison page's tables and the
 * figures both read this file. The run is in docs/research/2026-12-31-avif-default-quality/.
 * The imgproxy times are older: docs/research/2026-12-28-comparison-sizes/, at AVIF quality 50.
 */

export const strategies = [
  "micro-image",
  "micro-image on imgproxy",
  "next/image",
  "next/image, AVIF",
  "Plain img",
  "@unpic/react",
] as const;

/** What a figure can compare micro-image with. */
export const rivals = [
  "next/image",
  "next/image, AVIF",
  "Plain img",
  "@unpic/react",
] as const satisfies ReadonlyArray<(typeof strategies)[number]>;

/** What each one adds to the page's JavaScript, in kilobytes after gzip, without React. */
export const javascript: Record<(typeof strategies)[number], number> = {
  "micro-image": 2.2,
  "micro-image on imgproxy": 2.2,
  "next/image": 6.5,
  "next/image, AVIF": 6.5,
  "Plain img": 0,
  // its Next.js entry, which is the one the benchmark loads
  "@unpic/react": 9.1,
};

export const layouts = ["Full width", "768px column", "Grid cell", "240px thumbnail"] as const;

/** A row for each strategy, a column for each layout. */
type Cells = readonly (readonly number[])[];

export interface Screen {
  name: string;
  /** The viewport, in CSS px. */
  width: number;
  height: number;
  density: number;
  /** Kilobytes downloaded. */
  kb: Cells;
  /** Milliseconds from the document request until the image had downloaded. */
  ms: Cells;
}

export const screens: readonly Screen[] = [
  {
    name: "Desktop",
    width: 1920,
    height: 1080,
    density: 1,
    kb: [
      [151, 30, 24, 6],
      [147, 30, 25, 6],
      [175, 39, 25, 6],
      [150, 34, 22, 6],
      [175, 39, 25, 6],
      [175, 39, 25, 6],
    ],
    ms: [
      [345, 194, 164, 116],
      [868, 347, 312, 221],
      [364, 212, 166, 112],
      [338, 199, 156, 109],
      [362, 219, 170, 117],
      [361, 219, 167, 116],
    ],
  },
  {
    name: "Laptop",
    width: 1280,
    height: 800,
    density: 2,
    kb: [
      [151, 107, 74, 14],
      [147, 107, 71, 14],
      [665, 175, 175, 25],
      [559, 150, 150, 22],
      [665, 175, 175, 25],
      [665, 175, 175, 25],
    ],
    ms: [
      [342, 306, 275, 138],
      [864, 695, 530, 264],
      [773, 363, 359, 163],
      [680, 339, 339, 157],
      [778, 363, 364, 169],
      [780, 361, 367, 168],
    ],
  },
  {
    name: "Phone",
    width: 375,
    height: 812,
    density: 3,
    kb: [
      [64, 55, 14, 30],
      [62, 53, 14, 30],
      [75, 63, 25, 33],
      [66, 55, 22, 29],
      [75, 63, 25, 33],
      [75, 75, 75, 33],
    ],
    ms: [
      [266, 249, 142, 195],
      [490, 454, 264, 346],
      [276, 264, 168, 202],
      [267, 250, 160, 182],
      [279, 262, 177, 205],
      [278, 277, 281, 204],
    ],
  },
];
