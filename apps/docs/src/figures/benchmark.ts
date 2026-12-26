/**
 * What one eager image cost in the browser benchmark, for each way of writing it.
 * The comparison page's tables and the figures both read this file. The run is in
 * docs/research/2026-12-24-comparison-rust-proxy/.
 */

export const strategies = [
  "micro-image",
  "micro-image, sizes written",
  "micro-image on imgproxy",
  "next/image, WebP",
  "next/image, AVIF",
  "Hand-written sizes",
  "@unpic/react",
] as const;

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
      [117, 24, 19, 5],
      [117, 24, 19, 5],
      [115, 24, 20, 5],
      [175, 175, 175, 175],
      [150, 150, 150, 150],
      [175, 38, 25, 6],
      [175, 39, 25, 6],
    ],
    ms: [
      [396, 311, 320, 308],
      [301, 174, 155, 108],
      [1079, 557, 530, 438],
      [348, 347, 346, 345],
      [326, 326, 326, 328],
      [345, 216, 180, 119],
      [348, 209, 171, 113],
    ],
  },
  {
    name: "Laptop",
    width: 1280,
    height: 800,
    density: 2,
    kb: [
      [117, 84, 66, 15],
      [117, 84, 58, 11],
      [115, 84, 67, 15],
      [665, 665, 665, 665],
      [559, 559, 559, 559],
      [664, 175, 175, 25],
      [665, 175, 175, 25],
    ],
    ms: [
      [397, 361, 358, 315],
      [300, 274, 246, 132],
      [1092, 916, 823, 501],
      [735, 736, 739, 741],
      [651, 650, 650, 652],
      [733, 347, 345, 181],
      [739, 345, 346, 170],
    ],
  },
  {
    name: "Phone",
    width: 375,
    height: 812,
    density: 3,
    kb: [
      [51, 51, 15, 30],
      [51, 43, 11, 24],
      [49, 49, 15, 30],
      [75, 75, 75, 75],
      [66, 66, 66, 66],
      [75, 63, 25, 33],
      [75, 75, 75, 33],
    ],
    ms: [
      [347, 344, 318, 330],
      [237, 225, 135, 176],
      [711, 700, 501, 596],
      [268, 269, 269, 268],
      [260, 260, 258, 260],
      [269, 255, 184, 203],
      [269, 268, 268, 195],
    ],
  },
];
