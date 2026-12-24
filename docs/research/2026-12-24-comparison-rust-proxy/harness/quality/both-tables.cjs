// Two views anchored on next/image's shipped files (Next's real optimizeImage, AVIF q55 / WebP q75):
//  (1) same SSIMULACRA2 -> bytes micro-image AVIF 4:2:0 needs (log-bytes interpolation on its q sweep)
//  (2) same bytes -> SSIMULACRA2 micro-image AVIF 4:2:0 reaches at next/image's byte count
const fs = require("fs"),
  path = require("path");
const read = (f) => parseFloat(fs.readFileSync(f, "utf8"));
const med = (a) => {
  const s = [...a].sort((x, y) => x - y),
    n = s.length;
  return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
};
function frontier(dir) {
  const pts = fs
    .readdirSync(dir)
    .filter((f) => /^ours420-q\d+\.avif$/.test(f))
    .map((f) => ({
      b: fs.statSync(path.join(dir, f)).size,
      s: read(path.join(dir, f.replace(".avif", ".s2"))),
    }))
    .sort((a, b) => a.b - b.b);
  const fr = [];
  for (const p of pts) if (!fr.length || p.s > fr[fr.length - 1].s) fr.push(p);
  return fr;
}
const lerp = (fr, key, other, v) => {
  // interpolate `other` at fr[key]==v; null outside the sweep
  const lg = key === "b" ? Math.log : (x) => x,
    un = other === "b" ? Math.exp : (x) => x,
    lo = other === "b" ? Math.log : (x) => x;
  if (v < fr[0][key] || v > fr[fr.length - 1][key]) return null;
  for (let i = 1; i < fr.length; i++)
    if (v <= fr[i][key]) {
      const a = fr[i - 1],
        c = fr[i],
        x = (lg(v) - lg(a[key])) / (lg(c[key]) - lg(a[key]));
      return un(lo(a[other]) + x * (lo(c[other]) - lo(a[other])));
    }
};
const all = [];
for (const name of fs.readdirSync("out").filter((d) => fs.statSync("out/" + d).isDirectory()))
  for (const W of fs.readdirSync("out/" + name)) {
    const dir = `out/${name}/${W}`,
      fr = frontier(dir),
      r = { name, W: +W };
    for (const [k, f] of [
      ["avif", "nextreal-avif55.avif"],
      ["webp", "nextreal-webp75.webp"],
    ]) {
      const b = fs.statSync(path.join(dir, f)).size,
        s = read(path.join(dir, f.replace(/\.\w+$/, ".s2")));
      r[k] = { b, s, oursB: lerp(fr, "s", "b", s), oursS: lerp(fr, "b", "s", b) };
    }
    all.push(r);
  }
const kb = (b) => (b == null ? "n/a" : (b / 1024).toFixed(1) + " KB");
console.log("neom-landscape");
for (const r of all.filter((r) => r.name === "neom-landscape").sort((a, b) => b.W - a.W))
  console.log(
    r.W,
    "AVIF",
    kb(r.avif.b),
    r.avif.s.toFixed(1),
    "-> ours",
    kb(r.avif.oursB),
    (r.avif.oursB / r.avif.b).toFixed(2),
    "| ours s2 at",
    kb(r.avif.b),
    r.avif.oursS?.toFixed(1),
    "|| WebP",
    kb(r.webp.b),
    r.webp.s.toFixed(1),
    "-> ours",
    kb(r.webp.oursB),
    (r.webp.oursB / r.webp.b).toFixed(2),
    "| ours s2 at same bytes",
    r.webp.oursS?.toFixed(1)
  );
const d = (k) =>
  all.map((r) => (r[k].oursS == null ? null : r[k].oursS - r[k].s)).filter((x) => x != null);
console.log(
  "10 images: median s2 gain at next AVIF bytes",
  med(d("avif")).toFixed(1),
  "n",
  d("avif").length,
  "min",
  Math.min(...d("avif")).toFixed(1),
  all
    .filter((r) => r.avif.oursS != null)
    .reduce((a, b) => (b.avif.oursS - b.avif.s < a.avif.oursS - a.avif.s ? b : a)).name
);
console.log(
  "10 images: median s2 gain at next WebP bytes",
  med(d("webp")).toFixed(1),
  "n",
  d("webp").length,
  "min",
  Math.min(...d("webp")).toFixed(1)
);
console.log(
  "outside sweep:",
  all
    .filter((r) => r.avif.oursS == null || r.webp.oursS == null)
    .map((r) => r.name + " " + r.W)
    .join(", ") || "none"
);
for (const r of all
  .filter((r) => ["flat-graphic-text", "ui-text-light"].includes(r.name))
  .sort((a, b) => a.name.localeCompare(b.name) || b.W - a.W))
  console.log(
    r.name,
    r.W,
    "avif",
    r.avif.s.toFixed(1),
    "ours at same bytes",
    r.avif.oursS?.toFixed(1)
  );
