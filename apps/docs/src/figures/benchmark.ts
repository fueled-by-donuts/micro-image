/**
 * What one eager image cost in the browser benchmark, for each way of writing it, when
 * every one of them is told how wide its box is. The comparison page's tables and the
 * figures both read this file. The run is in docs/research/2026-12-28-comparison-sizes/.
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
  /** How wide each layout makes the photo, in CSS px. */
  boxes: readonly number[];
}

export const screens: readonly Screen[] = [
  {
    name: "Desktop",
    width: 1920,
    height: 1080,
    density: 1,
    kb: [
      [117, 24, 19, 5],
      [115, 24, 20, 5],
      [175, 39, 25, 6],
      [150, 34, 22, 6],
      [175, 38, 25, 6],
      [175, 39, 25, 6],
    ],
    ms: [
      [307, 163, 149, 105],
      [868, 347, 312, 221],
      [356, 215, 166, 113],
      [332, 203, 157, 111],
      [352, 216, 168, 113],
      [355, 217, 168, 113],
    ],
    boxes: [1920, 768, 632, 240],
  },
  {
    name: "Laptop",
    width: 1280,
    height: 800,
    density: 2,
    kb: [
      [117, 84, 58, 11],
      [115, 84, 56, 11],
      [665, 175, 175, 25],
      [559, 150, 150, 22],
      [665, 175, 175, 25],
      [665, 175, 175, 25],
    ],
    ms: [
      [307, 280, 250, 128],
      [864, 695, 530, 264],
      [742, 353, 354, 171],
      [659, 332, 332, 156],
      [743, 352, 353, 169],
      [741, 353, 351, 168],
    ],
    boxes: [1280, 768, 616, 240],
  },
  {
    name: "Phone",
    width: 375,
    height: 812,
    density: 3,
    kb: [
      [51, 43, 11, 24],
      [49, 42, 11, 24],
      [75, 63, 25, 33],
      [66, 55, 22, 29],
      [75, 63, 25, 33],
      [75, 75, 75, 33],
    ],
    ms: [
      [241, 229, 131, 167],
      [490, 454, 264, 346],
      [274, 260, 172, 203],
      [265, 248, 161, 186],
      [275, 259, 172, 203],
      [275, 275, 275, 202],
    ],
    boxes: [375, 343, 164, 240],
  },
];
