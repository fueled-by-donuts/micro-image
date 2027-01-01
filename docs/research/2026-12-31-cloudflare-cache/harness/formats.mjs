// Does one URL ever answer with a format the client can't open, and is a repeat a HIT?
// node formats.mjs https://host [https://allowed-site]     NO_CACHE=1 for a host with no cache rule
import https from "node:https";

const host = process.argv[2];
const site = process.argv[3] ?? "https://micro-image.sirois.xyz";
const run = Date.now();
let bad = 0;
const cached = !process.env.NO_CACHE;

const get = (path, accept, method = "GET", extra = {}) =>
  new Promise((resolve, reject) => {
    const headers = { ...(accept === null ? {} : { accept }), ...extra };
    https
      .request(host + path, { method, headers }, (res) => {
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => {
          const body = Buffer.concat(chunks);
          resolve({ status: res.statusCode, headers: res.headers, body, kind: sniff(body) });
        });
      })
      .on("error", reject)
      .end();
  });

// The bytes, not the Content-Type: a mix-up could also swap the header.
const sniff = (b) => {
  if (b.subarray(4, 12).toString("latin1") === "ftypavif") return "avif";
  if (b.subarray(0, 4).toString("latin1") === "RIFF") return "webp";
  if (b[0] === 0xff && b[1] === 0xd8) return "jpeg";
  return b[0] === 0x7b ? "json" : "other";
};

const check = (ok, line) => {
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"} ${line}`);
};

const photo = (q) =>
  `/cache?image=${encodeURIComponent(`https://picsum.photos/id/1015/1600/1000.jpg`)}&${q}`;

// name: [Accept, the formats this client can open, the one the proxy should pick]
const clients = {
  avif: ["image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8", "avif"],
  webp: ["image/webp,image/png,image/svg+xml,image/*;q=0.8,*/*;q=0.5", "webp"],
  jpeg: ["image/png,image/svg+xml,image/*;q=0.8,*/*;q=0.5", "jpeg"],
};
const names = Object.keys(clients);
const orders = names.flatMap((a) =>
  names.filter((b) => b !== a).map((b) => [a, b, names.find((c) => c !== a && c !== b)])
);

console.log("## Every order, each on its own URL, three rounds");
let width = 300 + (run % 400);
for (const order of orders) {
  const path = photo(`width=${width++}&run=${run}`);
  for (const round of [1, 2, 3]) {
    for (const name of order) {
      const [accept, want] = clients[name];
      const r = await get(path, accept);
      check(
        r.kind === want &&
          r.headers["content-type"] === `image/${want}` &&
          (!cached || round < 3 || r.headers["cf-cache-status"] === "HIT"),
        `${order.join(">")} round ${round} ${name}: ${r.status} ${r.kind} ${r.headers["cf-cache-status"]}`
      );
    }
  }
}

console.log("## All three at once, 20 requests each, on a URL nobody has asked for");
{
  const path = photo(`width=${width++}&run=${run}`);
  const jobs = Array.from({ length: 60 }, (_, i) => names[i % 3]);
  const answers = await Promise.all(jobs.map((name) => get(path, clients[name][0])));
  const wrong = answers.filter((r, i) => r.kind !== clients[jobs[i]][1]).length;
  const tally = {};
  for (const r of answers)
    tally[r.headers["cf-cache-status"]] = (tally[r.headers["cf-cache-status"]] ?? 0) + 1;
  check(wrong === 0, `${wrong} of ${jobs.length} wrong, ${JSON.stringify(tally)}`);
}

console.log("## Unusual Accept headers on one warm URL (can = formats the client accepts)");
{
  const path = photo(`width=${width++}&run=${run}`);
  for (const name of names) await get(path, clients[name][0]);
  for (const [accept, can] of [
    [null, ["jpeg"]],
    ["*/*", ["jpeg"]],
    ["image/*", ["jpeg"]],
    ["image/webp,image/avif", ["avif", "webp"]],
    ["IMAGE/WEBP", ["webp"]],
    ["image/avif;q=0,image/webp", ["webp"]],
    ["image/webp;q=0,image/avif;q=0,*/*", ["jpeg"]],
    ["image/avif;q=0.1,image/webp;q=0.9", ["avif", "webp"]],
    ["image/avif-sequence", ["jpeg"]],
    ["image/avif;q=0.0,image/webp;q=0.000,*/*", ["jpeg"]],
  ]) {
    for (const round of [1, 2]) {
      const r = await get(path, accept);
      check(
        can.includes(r.kind),
        `round ${round} ${accept}: ${r.kind} ${r.headers["cf-cache-status"]}`
      );
    }
  }
}

const show = async (title, path, accept = clients.avif[0], times = 3) => {
  for (let i = 1; i <= times; i++) {
    const r = await get(path, accept);
    const h = r.headers;
    console.log(
      `${title} #${i}: ${r.status} ${r.kind} ${h["cf-cache-status"]} age=${h.age ?? "-"} cache-control=${h["cache-control"] ?? "none"}`
    );
  }
};
const enc = encodeURIComponent;
console.log("## Everything that isn't a photo");
await show(
  "refused source",
  `/cache?image=${enc("https://example.com/a.jpg")}&width=100&run=${run}`
);
await show("source answers 404", `/cache?image=${enc(`${site}/no-such-${run}.jpg`)}&width=100`);
await show("source isn't an image", `/cache?image=${enc(`${site}/`)}&width=100&run=${run}`);
await show("unknown format", `${photo(`width=100&format=bmp&run=${run}`)}`);
await show(
  "meta",
  `/cache?meta=1&image=${enc("https://picsum.photos/id/1015/1600/1000.jpg")}&run=${run}`
);
await show(
  "meta, refused source",
  `/cache?meta=1&image=${enc("https://example.com/a.jpg")}&run=${run}`
);
await show(
  "format=webp, JPEG client",
  photo(`width=${width++}&format=webp&run=${run}`),
  "image/jpeg"
);
await show("unknown path", `/no-such-${run}`);

console.log("## Revalidation");
{
  const path = photo(`width=${width++}&run=${run}`);
  const first = await get(path, clients.avif[0]);
  const again = await get(path, clients.avif[0], "GET", { "if-none-match": first.headers.etag });
  check(
    again.status === 304 && again.body.length === 0,
    `If-None-Match: ${again.status} ${again.headers["cf-cache-status"]}`
  );
  const other = await get(path, clients.webp[0], "GET", { "if-none-match": first.headers.etag });
  check(
    other.status === 200 && other.kind === "webp",
    `the AVIF's ETag from a WebP client: ${other.status} ${other.kind}`
  );
}
console.log(bad ? `${bad} FAILED` : "all checks passed");
process.exitCode = bad ? 1 : 0;
