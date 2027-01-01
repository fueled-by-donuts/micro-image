/**
 * What one eager image cost in the browser benchmark, for each way of writing it, when
 * every one of them is told how wide its box is. The comparison page's tables and the
 * figures both read this file. The run is in docs/research/2027-01-01-comparison-http2/.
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
  "micro-image": 2.1,
  "micro-image on imgproxy": 2.1,
  "next/image": 6.6,
  "next/image, AVIF": 6.6,
  "Plain img": 0,
  // its Next.js entry, which is the one the benchmark loads
  "@unpic/react": 9.3,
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
      [147, 30, 24, 6],
      [175, 38, 25, 6],
      [106, 23, 15, 3],
      [175, 38, 25, 6],
      [175, 38, 25, 6],
    ],
    ms: [
      [210, 116, 112, 98],
      [928, 358, 329, 225],
      [228, 123, 115, 97],
      [176, 111, 104, 96],
      [229, 122, 120, 97],
      [230, 123, 112, 97],
    ],
  },
  {
    name: "Laptop",
    width: 1280,
    height: 800,
    density: 2,
    kb: [
      [151, 107, 73, 13],
      [147, 107, 71, 13],
      [664, 175, 175, 25],
      [412, 106, 106, 15],
      [664, 175, 175, 25],
      [664, 175, 175, 25],
    ],
    ms: [
      [211, 176, 151, 103],
      [930, 738, 559, 267],
      [611, 229, 231, 112],
      [415, 176, 176, 104],
      [611, 229, 236, 112],
      [612, 230, 229, 112],
    ],
  },
  {
    name: "Phone",
    width: 375,
    height: 812,
    density: 3,
    kb: [
      [64, 54, 13, 30],
      [61, 53, 13, 30],
      [75, 62, 25, 33],
      [46, 38, 15, 20],
      [75, 62, 25, 33],
      [75, 75, 75, 33],
    ],
    ms: [
      [144, 137, 105, 116],
      [513, 470, 272, 360],
      [152, 143, 123, 119],
      [130, 123, 106, 109],
      [152, 143, 114, 120],
      [153, 153, 152, 119],
    ],
  },
];
