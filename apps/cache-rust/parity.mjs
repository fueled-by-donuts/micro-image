// Sends every case to the Node server and to this one and compares status, headers and body.
//   node parity.mjs [path to the Rust binary]
// Build both first: `npm run build` in apps/cache, `cargo build --release` here.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import http from "node:http";
import { tmpdir } from "node:os";
import { gzipSync } from "node:zlib";
import sharp from "sharp";

const here = new URL(".", import.meta.url).pathname;
const binary = process.argv[2] ?? `${here}target/release/micro-image-cache`;

/** Deterministic pixels with gradients, edges and grain. */
function pixels(width, height, channels) {
  const data = Buffer.alloc(width * height * channels);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      for (let c = 0; c < channels; c++) {
        const wave = 128 + 90 * Math.sin((x * (c + 1)) / 37 + y / 53);
        const edge = x > width * 0.6 && x < width * 0.7 ? 60 : 0;
        data[(y * width + x) * channels + c] = Math.min(255, wave + edge + ((x * 7 + y * 13) % 9));
      }
    }
  }
  return sharp(data, { raw: { width, height, channels } });
}

const animated = async (format) => {
  const frames = Buffer.concat([
    await pixels(60, 40, 3).raw().toBuffer(),
    await pixels(60, 40, 3).negate().raw().toBuffer(),
  ]);
  return sharp(frames, { raw: { width: 60, height: 80, channels: 3, pageHeight: 40 } })
    [format]({ loop: 0, delay: [100, 100] })
    .toBuffer();
};

const chunk = (type, data) => {
  // libvips never reads this file's CRCs: the walk stops at acTL
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  return out;
};

const jpeg = await pixels(1500, 1100, 3).jpeg({ quality: 88 }).toBuffer();
const progressive444 = await pixels(2000, 1300, 3)
  .jpeg({ progressive: true, chromaSubsampling: "4:4:4" })
  .toBuffer();
const damaged = Buffer.from(progressive444);
damaged.fill(0x5a, damaged.length - 4000, damaged.length - 3000);
const small = await pixels(300, 200, 3).jpeg({ quality: 1 }).toBuffer();
const png = await pixels(640, 480, 3).png().toBuffer();
const svg = Buffer.from(
  '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30"><circle cx="9" cy="9" r="8"/></svg>'
);
const apng = Buffer.concat([
  png.subarray(0, 33),
  chunk("acTL", Buffer.from([0, 0, 0, 5, 0, 0, 0, 0])),
  png.subarray(33),
]);

/** name -> [content type, body, extra headers, status] */
const files = {
  "baseline.jpg": ["image/jpeg", jpeg],
  "progressive.jpg": [
    "image/jpeg",
    await pixels(2900, 1700, 3).jpeg({ quality: 80, progressive: true }).toBuffer(),
  ],
  "progressive-444.jpg": ["image/jpeg", progressive444],
  "progressive-grey.jpg": [
    "image/jpeg",
    await pixels(1999, 1001, 3).greyscale().jpeg({ progressive: true }).toBuffer(),
  ],
  "progressive-cut.jpg": [
    "image/jpeg",
    progressive444.subarray(0, Math.floor(progressive444.length * 0.8)),
  ],
  "progressive-strip.jpg": [
    "image/jpeg",
    await pixels(2000, 6, 3).jpeg({ progressive: true, chromaSubsampling: "4:4:4" }).toBuffer(),
  ],
  // the same bytes under two content types must not share an output
  "mislabelled.webp": ["image/webp", small],
  "labelled.jpg": ["image/jpeg", small],
  "sixteen-bit.png": [
    "image/png",
    await pixels(900, 700, 4).toColourspace("rgb16").png().toBuffer(),
  ],
  // valid markers, damaged data inside a luma scan
  "progressive-damaged.jpg": ["image/jpeg", damaged],
  "444.jpg": [
    "image/jpg",
    await pixels(801, 599, 3).jpeg({ chromaSubsampling: "4:4:4" }).toBuffer(),
  ],
  "grey.jpg": ["image/jpeg", await pixels(900, 700, 3).greyscale().jpeg().toBuffer()],
  "cmyk.jpg": ["image/jpeg", await pixels(900, 700, 3).toColourspace("cmyk").jpeg().toBuffer()],
  "p3.jpg": ["image/jpeg", await pixels(1200, 900, 3).withIccProfile("p3").jpeg().toBuffer()],
  "srgb.jpg": ["image/jpeg", await pixels(1200, 900, 3).withIccProfile("srgb").jpeg().toBuffer()],
  "exif.jpg": [
    "image/jpeg",
    await pixels(1200, 700, 3).withMetadata({ orientation: 6 }).jpeg().toBuffer(),
  ],
  "tiny-q1.jpg": ["image/jpeg", await pixels(700, 500, 3).jpeg({ quality: 1 }).toBuffer()],
  "rgb.png": ["image/png", png],
  "rgba.png": ["image/png", await pixels(700, 500, 4).png().toBuffer()],
  "grey-alpha.png": ["image/png", await pixels(300, 200, 4).toColourspace("b-w").png().toBuffer()],
  "palette.png": ["image/png", await pixels(500, 400, 3).png({ palette: true }).toBuffer()],
  "rgb16.png": ["image/png", await pixels(500, 400, 3).toColourspace("rgb16").png().toBuffer()],
  "p3.png": ["image/png", await pixels(500, 400, 4).withIccProfile("p3").png().toBuffer()],
  "tall.png": ["image/png", await pixels(300, 6000, 3).png().toBuffer()],
  "one.png": ["image/png", await pixels(1, 1, 4).png().toBuffer()],
  "line.png": ["image/png", await pixels(3000, 1, 3).png().toBuffer()],
  "lossy.webp": ["image/webp", await pixels(1300, 900, 3).webp().toBuffer()],
  "alpha.webp": ["image/webp", await pixels(1300, 900, 4).webp().toBuffer()],
  "lossless.webp": ["image/webp", await pixels(700, 500, 4).webp({ lossless: true }).toBuffer()],
  "still.gif": ["image/gif", await pixels(400, 300, 3).gif().toBuffer()],
  "animated.gif": ["image/gif", await animated("gif")],
  "animated.webp": ["image/webp", await animated("webp")],
  "animated.png": ["image/png", apng],
  "vector.svg": ["image/svg+xml", svg],
  "vector-as.png": ["image/png", svg],
  "tiff-as.png": ["image/png", await pixels(60, 40, 3).tiff().toBuffer()],
  "avif-as.png": ["image/png", await pixels(60, 40, 3).avif().toBuffer()],
  "interlaced.png": ["image/png", await pixels(700, 500, 3).png({ progressive: true }).toBuffer()],
  "encoded.svg": ["image/svg+xml", gzipSync(svg), { "content-encoding": "gzip" }],
  "wrong-type.png": ["image/png", jpeg],
  "truncated.jpg": ["image/jpeg", jpeg.subarray(0, jpeg.length >> 1)],
  "truncated.png": ["image/png", png.subarray(0, png.length >> 1)],
  "garbage.jpg": ["image/jpeg", Buffer.from("not an image")],
  "empty.jpg": ["image/jpeg", Buffer.alloc(0)],
  "page.html": ["text/html", Buffer.from("<p>hi")],
  // a type the proxy relays and never decodes, so a lookup answers 415
  "photo.avif": ["image/avif", await pixels(700, 500, 3).avif({ effort: 0 }).toBuffer()],
  "charset.jpg": ["IMAGE/JPEG; charset=utf-8", jpeg],
  "none.bin": [undefined, jpeg],
  "moved.jpg": ["text/plain", Buffer.from(""), { location: "/baseline.jpg" }, 302],
  "moved-out.jpg": ["text/plain", Buffer.from(""), { location: "http://127.0.0.1:1/" }, 302],
  "moved-ftp.jpg": ["text/plain", Buffer.from(""), { location: "ftp://example.com/" }, 302],
  "moved-nowhere.jpg": ["text/plain", Buffer.from(""), {}, 302],
  "loop.jpg": ["text/plain", Buffer.from(""), { location: "/loop.jpg" }, 302],
  "error.jpg": ["image/jpeg", jpeg, {}, 500],
  "huge.jpg": ["image/jpeg", Buffer.alloc(3_000_000)],
};
// Every way a camera can store a photo. 1500 wide puts some widths on each side of the
// points where the shrink-on-load factor changes, for the stored and the upright picture.
for (let orientation = 2; orientation <= 8; orientation++) {
  files[`turned-${orientation}.jpg`] = [
    "image/jpeg",
    await pixels(1500, 1100, 3)
      .withMetadata({ orientation })
      .jpeg({ progressive: orientation % 2 === 0 })
      .toBuffer(),
  ];
}
files["turned.png"] = [
  "image/png",
  await pixels(500, 400, 4).withMetadata({ orientation: 5 }).png().toBuffer(),
];
files["turned.webp"] = [
  "image/webp",
  await pixels(1300, 900, 4).withMetadata({ orientation: 8 }).webp().toBuffer(),
];
// smaller than anything made from it, so the original would win if it were upright
files["turned-q1.jpg"] = [
  "image/jpeg",
  await pixels(700, 500, 3).withMetadata({ orientation: 6 }).jpeg({ quality: 1 }).toBuffer(),
];
// smaller than its own output too, and only the height cap rules it out
files["tall-q1.jpg"] = ["image/jpeg", await pixels(40, 4200, 3).jpeg({ quality: 1 }).toBuffer()];
// smaller than the placeholder made from it, which must still not be the file itself
files["tiny.webp"] = ["image/webp", await pixels(12, 9, 3).webp({ quality: 1 }).toBuffer()];
const photo = new URL("../docs/public/neom-bA32w6lebJg-unsplash.jpg", import.meta.url);
if (existsSync(photo)) files["photo.jpg"] = ["image/jpeg", readFileSync(photo)];

const origin = http.createServer((request, response) => {
  const file = files[decodeURIComponent(request.url.slice(1).split("?")[0])];
  if (!file) return response.writeHead(404).end();
  const [type, body, headers = {}, status = 200] = file;
  response.writeHead(status, { ...(type && { "content-type": type }), ...headers }).end(body);
});
origin.listen(0, "127.0.0.1");
await once(origin, "listening");
const at = `http://127.0.0.1:${origin.address().port}`;

const agent = new http.Agent({ keepAlive: true });
const get = (port, path, headers = {}, method = "GET") =>
  new Promise((resolve, reject) => {
    http
      .request({ host: "127.0.0.1", port, path, headers, method, agent }, (response) => {
        const parts = [];
        response.on("data", (part) => parts.push(part));
        response.on("end", () =>
          resolve({
            status: response.statusCode,
            headers: response.headers,
            body: Buffer.concat(parts),
          })
        );
      })
      .on("error", reject)
      .end();
  });

const children = [];
process.on("exit", () => children.forEach((child) => child.kill()));

async function start(command, args, port, chroma, allowed, heldPixels, tokens) {
  const env = {
    ...process.env,
    PORT: port,
    RENDER: "1",
    MALLOC_ARENA_MAX: "2",
    TRUSTED_ORIGINS: at,
    AVIF_CHROMA: chroma,
    ALLOWED_IMAGE_ORIGINS: allowed,
    MAX_HELD_PIXELS: heldPixels,
    UPSTREAM_MAX_BYTES: String(files["photo.jpg"] ? 4_000_000 : 2_900_000),
    ...tokens,
    ...(tokens?.CACHE_DIR && { CACHE_DIR: `${tokens.CACHE_DIR}/${port}` }),
  };
  const child = spawn(command, args, { env, stdio: ["ignore", "ignore", "inherit"] });
  children.push(child);
  for (let tries = 0; tries < 1200; tries++) {
    if (await get(port, "/").catch(() => false)) return child;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw new Error(`${command} did not start`);
}

const cases = [];
const source = (name) => `image=${encodeURIComponent(`${at}/${name}`)}`;
for (const name of Object.keys(files)) {
  for (const width of [1, 16, 100, 333, 400, 725, 1200, 5000]) {
    for (const format of ["", "&format=webp", "&format=png"]) {
      cases.push([`${source(name)}&width=${width}${format}`]);
    }
  }
  cases.push([`${source(name)}&width=300&format=avif`], [`${source(name)}&width=120&format=gif`]);
  cases.push(
    [`${source(name)}&width=300&blur=5`],
    [`${source(name)}&blur=true&format=webp&quality=20`]
  );
  cases.push([`${source(name)}&meta=1`]);
  cases.push([source(name)], [`${source(name)}&format=original`, { accept: "image/avif" }]);
}
for (const name of ["mislabelled.webp", "labelled.jpg"]) {
  cases.push([`${source(name)}&format=webp&quality=100`]);
}
// smaller than their outputs: right for the first, but not blurred, and 1 px too wide
for (const query of ["width=300", "width=300&blur=1", "width=299"]) {
  cases.push([`${source("labelled.jpg")}&quality=100&${query}`]);
}
// every width near the points where the JPEG shrink-on-load factor changes
if (files["photo.jpg"]) {
  // Every width here reuses one of two decodes. 160 is the one that once differed, when the
  // held pixels lost the tile layout a streaming decode has.
  for (let width = 100; width <= 700; width += 4) {
    cases.push([`${source("photo.jpg")}&width=${width}&format=png`]);
  }
  for (const factor of [2, 3, 4, 5, 8, 9]) {
    for (const offset of [-1, 0, 1]) {
      cases.push([`${source("photo.jpg")}&width=${Math.round(5272 / factor) + offset}`]);
    }
  }
  // the widths `<Image>` offers above 1900px
  for (const width of [2000, 2200, 2400, 2600, 2800, 3000, 3200, 3400, 3600, 3840]) {
    cases.push([`${source("photo.jpg")}&width=${width}&format=webp`]);
  }
  cases.push([`${source("photo.jpg")}&width=3840&format=avif`]);
}
for (const accept of [
  "image/avif,image/webp,*/*",
  "image/webp,image/avif;q=0.5",
  "image/avif;q=0,image/webp",
  "image/*",
]) {
  cases.push([`${source("rgb.png")}&width=200`, { accept }]);
}
for (const query of [
  "",
  "width=100",
  "image=",
  "image=not-a-url",
  "image=ftp://example.com/a.jpg",
  "image=http://10.0.0.1/a.jpg",
  "image=http://169.254.169.254/latest",
  "image=http://[::1]/a.jpg",
  "image=http://[::ffff:127.0.0.1]/a.jpg",
  "image=http://0x7f.1/a.jpg",
  "image=http://localhost:1/a.jpg",
  `${source("rgb.png")}&format=bmp`,
  `${source("rgb.png")}&format=constructor`,
  `${source("missing.png")}`,
  `${source("missing.png")}&meta=1`,
  `${source("rgb.png")}&meta`,
  `${source("rgb.png")}&meta=&width=100&format=avif`,
  `${source("rgb.png")}&meta=1&meta=0`,
  `${source("rgb.png")}&meta&format=webp&format=avif`,
  `${source("rgb.png")}&${source("rgba.png")}&meta`,
  "meta=1",
  "image=http://10.0.0.1/a.jpg&meta=1",
  `${source("rgb.png")}&width=200.4&quality=55.5`,
  `${source("rgb.png")}&width=abc&quality=-3&blur=x&format=`,
  `${source("rgb.png")}&width=0x40&format=JPEG`,
  `${source("rgb.png")}&width=1&width=2`,
  `${source("rgb.png")}&width=100&unknown=1`,
]) {
  cases.push([query]);
}

const compared = [
  "content-type",
  "cache-control",
  "vary",
  "etag",
  "content-security-policy",
  "x-content-type-options",
  "www-authenticate",
];
const digest = ({ status, headers, body }) =>
  [
    status,
    ...compared.map((name) => headers[name]),
    createHash("sha1").update(body).digest("hex"),
  ].join(" | ");

async function answer(port, path, headers, method) {
  const first = await get(port, path, headers, method);
  const again = await get(port, path, headers, method);
  const tag = first.headers.etag;
  const fresh = tag && (await get(port, path, { ...headers, "if-none-match": tag }));
  return [digest(first), digest(again), fresh && digest(fresh)].join("\n   ");
}

/** Holds every port open until all are known, so none is handed out twice. */
async function freePorts(count) {
  const probes = Array.from({ length: count }, () => http.createServer().listen(0, "127.0.0.1"));
  await Promise.all(probes.map((probe) => once(probe, "listening")));
  const ports = probes.map((probe) => probe.address().port);
  await Promise.all(probes.map((probe) => once(probe.close(), "close")));
  return ports;
}

let compares = 0;
let different = 0;
/** Starts one of each server, and sends every case to both at once, in order. */
async function compare(ports, chroma, cases, allowed = "*", heldPixels = "", tokens = {}) {
  const [node, rust] = await Promise.all([
    start("node", [`${here}../cache/dist/index.js`], ports[0], chroma, allowed, heldPixels, tokens),
    start(binary, [], ports[1], chroma, allowed, heldPixels, tokens),
  ]);
  for (const [query, headers, method] of cases) {
    if (typeof query === "function") {
      await query();
      continue;
    }
    const path = `/cache?${query}`;
    const answers = await Promise.all(ports.map((port) => answer(port, path, headers, method)));
    compares++;
    if (answers[0] !== answers[1]) {
      different++;
      console.log(`DIFF ${chroma} ${decodeURIComponent(query)} ${JSON.stringify(headers ?? {})}`);
      console.log(` node ${answers[0]}\n rust ${answers[1]}`);
    }
  }
  node.kill();
  rust.kill();
  await Promise.all([rust, node].map((child) => child.exitCode ?? once(child, "exit")));
}

const avif = Object.keys(files).flatMap((name) => [
  [`${source(name)}&width=300&format=avif`],
  [`${source(name)}&width=101&format=avif&quality=50`],
]);
const allowlist = [
  `${source("rgb.png")}&width=100`,
  "image=https://b.example/a.jpg",
  "image=https://b.example/a.jpg&meta=1",
  "image=https://a.example@b.example/a.jpg",
  "image=http://10.0.0.1/a.jpg",
  "image=not-a-url",
].map((query) => [query]);
const tooLarge = [
  "interlaced.png",
  "alpha.webp",
  "progressive-444.jpg",
  "rgb.png",
  "444.jpg",
].flatMap((name) => [[`${source(name)}&width=100&format=webp`], [`${source(name)}&meta=1`]]);
// The photo's cases reuse decodes the server holds, so they stay together and in order. They are
// also half of the work.
const ofPhoto = ([query]) => query.startsWith(source("photo.jpg"));

// An origin that sends a broken file once. Both servers keep the failure for a minute, then
// download and convert again. Another width asked for in between must not prolong it.
files["late.png"] = files["garbage.jpg"];
const late = (width) => [`${source("late.png")}&width=${width}`];
const lateMeta = [`${source("late.png")}&meta=1`];
const wait = (seconds) => [() => new Promise((resolve) => setTimeout(resolve, seconds * 1000))];
const recovery = [
  late(100),
  [() => void (files["late.png"] = files["rgb.png"])],
  late(100),
  lateMeta,
  wait(30),
  late(200),
  wait(31),
  late(100),
  late(300),
  lateMeta,
];

// A private proxy, whose images can be cleared. The file changes under its url.
files["replaced.png"] = files["rgb.png"];
const replaced = `${source("replaced.png")}&width=100`;
const reader = { authorization: "Bearer read" };
const cleaner = { authorization: "Bearer clear" };
const tokens = { ACCESS_TOKEN: "read", CLEAR_TOKEN: "clear" };
const guarded = [
  [replaced],
  [replaced, cleaner],
  [replaced, { authorization: "read" }],
  [replaced, reader],
  [`${source("replaced.png")}&meta=1`, reader],
  [() => void (files["replaced.png"] = files["rgba.png"])],
  [replaced, reader],
  [replaced, {}, "DELETE"],
  [replaced, reader, "DELETE"],
  [replaced, reader],
  [replaced, cleaner, "DELETE"],
  [replaced, reader],
  [`${source("replaced.png")}&meta=1`, reader],
  ["", cleaner, "DELETE"],
];

// the same with a disk cache, which a clear sent right after an answer must empty too
files["stored.png"] = files["rgb.png"];
const onDisk = `${source("stored.png")}&width=100`;
const clearedOnDisk = [
  [onDisk, reader],
  [() => void (files["stored.png"] = files["rgba.png"])],
  [onDisk, cleaner, "DELETE"],
  [onDisk, reader],
];

// each round has servers of its own, so none can change what another one tests
const rounds = [
  ["4:2:0", cases.filter(ofPhoto)],
  ["4:2:0", cases.filter((one) => !ofPhoto(one))],
  ["", avif],
  ["4:4:4", avif],
  ["", allowlist, `${at}, https://a.example`],
  ["", recovery],
  // 700x500 is over this limit, and only the formats decoded whole are held to it
  ["", tooLarge, "*", "349999"],
  // an animation is relayed, never decoded, so no limit makes it a failure
  ["", [[`${source("animated.webp")}&width=100`]], "*", "1"],
  ["", guarded, "*", "", tokens],
  ["", clearedOnDisk, "*", "", { ...tokens, CACHE_DIR: mkdtempSync(`${tmpdir()}/parity-`) }],
];
const ports = await freePorts(rounds.length * 2);
await Promise.all(rounds.map((round, i) => compare(ports.slice(i * 2, i * 2 + 2), ...round)));
console.log(`${compares} cases, ${different} different`);

origin.close();
origin.closeAllConnections();
agent.destroy();
process.exitCode = different === 0 ? 0 : 1;
