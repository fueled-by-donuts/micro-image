// WebP efforts (libwebp method) against the shipped effort 4, q75. Writes files and CPU in the layout score.py and analyse.py read (OUT=/w/outw).
const sharp = require("/w/sharp/node_modules/sharp"),
  fs = require("fs");
sharp.concurrency(1);
sharp.cache(false);
const O = "/w/outw";
fs.mkdirSync(O + "/sharp", { recursive: true });
fs.mkdirSync("/w/refw", { recursive: true });
(async () => {
  const rows = [];
  const list = fs
    .readFileSync("/w/refs/list.tsv", "utf8")
    .trim()
    .split("\n")
    .map((l) => l.split("\t"));
  fs.writeFileSync("/w/refw/list.tsv", list.map((l) => l.join("\t")).join("\n") + "\n");
  for (const [n, w, h] of list) {
    const d = fs.readFileSync(`/w/refs/${n}.rgb`),
      raw = { width: +w, height: +h, channels: 3 };
    fs.copyFileSync(`/w/refs/${n}.png`, `/w/refw/${n}.png`);
    for (const e of [4, 3, 2, 1, 0])
      for (const q of [65, 70, 75, 80, 85]) {
        const c = `webp-e${e}`;
        fs.mkdirSync(`${O}/${c}`, { recursive: true });
        const f = () => sharp(d, { raw }).webp({ quality: q, effort: e }).toBuffer();
        let b = await f();
        const t = process.cpuUsage();
        for (let i = 0; i < 5; i++) b = await f();
        const u = process.cpuUsage(t);
        fs.writeFileSync(`${O}/${c}/${n}-q${q}.avif`, b);
        if (e === 4 && q === 75) {
          fs.writeFileSync(`${O}/sharp/${n}-q50.avif`, b);
          fs.writeFileSync(`/w/refw/${n}.sharp.avif`, b);
        }
        rows.push(
          [c, n, q === 75 ? 50 : q, ((u.user + u.system) / 5e3).toFixed(2), 0, b.length].join("\t")
        );
        if (q === 75) fs.renameSync(`${O}/${c}/${n}-q75.avif`, `${O}/${c}/${n}-q50.avif`);
      }
  }
  fs.writeFileSync(O + "/sweep.tsv", rows.join("\n") + "\n");
})();
