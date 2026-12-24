// Collect scores, quality-match ours (4:2:0, 4:4:4) to next AVIF q55 and next WebP q75.
const fs = require("fs"),
  path = require("path");
const OUT = process.argv[2] || "out",
  JSON_OUT = process.argv[3] || "scores.json";
const read = (f) => (fs.existsSync(f) ? parseFloat(fs.readFileSync(f, "utf8")) : NaN);
const data = {};
const ONLY = process.env.IMAGES ? process.env.IMAGES.split(",") : null;
for (const name of fs
  .readdirSync(OUT)
  .filter((d) => fs.statSync(path.join(OUT, d)).isDirectory() && (!ONLY || ONLY.includes(d))))
  for (const W of fs.readdirSync(path.join(OUT, name))) {
    const dir = path.join(OUT, name, W),
      row = {};
    for (const f of fs.readdirSync(dir).filter((f) => /\.(avif|webp)$/.test(f))) {
      const id = f.replace(/\.(avif|webp)$/, "");
      row[id] = {
        bytes: fs.statSync(path.join(dir, f)).size,
        s2: read(path.join(dir, id + ".s2")),
        ba: read(path.join(dir, id + ".ba")),
      };
    }
    (data[name] ??= {})[W] = row;
  }
// Pareto frontier of (bytes, quality): points sorted by bytes, each strictly better than all cheaper ones.
// quality = s2 (higher better) or -ba (lower butteraugli better).
function bytesAt(row, prefix, metric, target) {
  const pts = Object.entries(row)
    .filter(([k]) => k.startsWith(prefix + "-q"))
    .map(([, v]) => ({ b: v.bytes, s: metric === "s2" ? v.s2 : -v.ba }))
    .sort((a, b) => a.b - b.b);
  const fr = [];
  for (const p of pts) if (!fr.length || p.s > fr[fr.length - 1].s) fr.push(p);
  const t = metric === "s2" ? target : -target;
  if (t > fr[fr.length - 1].s) return { bytes: fr[fr.length - 1].b, cens: ">" }; // not reached at q<=80
  if (t <= fr[0].s) return { bytes: fr[0].b, cens: t < fr[0].s ? "<" : "" }; // already exceeded at q30
  for (let i = 1; i < fr.length; i++)
    if (t <= fr[i].s) {
      const a = fr[i - 1],
        c = fr[i],
        x = (t - a.s) / (c.s - a.s);
      return { bytes: Math.exp(Math.log(a.b) + x * (Math.log(c.b) - Math.log(a.b))), cens: "" };
    }
}
const rows = [];
for (const [name, ws] of Object.entries(data))
  for (const [W, row] of Object.entries(ws)) {
    const r = {
      name,
      W: +W,
      shipped: {
        ours420q50: row["shipped"],
        nextavifq55: row["nextreal-avif55"],
        nextwebpq75: row["nextreal-webp75"],
      },
    };
    for (const metric of ["s2", "ba"])
      for (const [tk, tid] of [
        ["avif", "nextreal-avif55"],
        ["webp", "nextreal-webp75"],
      ]) {
        const theirs = row[tid];
        for (const ours of ["ours420", "ours444"]) {
          const m = bytesAt(row, ours, metric, theirs[metric]);
          r[`${metric}_${ours}_vs_${tk}`] = {
            oursBytes: Math.round(m.bytes),
            theirBytes: theirs.bytes,
            ratio: m.bytes / theirs.bytes,
            cens: m.cens,
          };
        }
      }
    r.s2_gap_shipped = row["shipped"].s2 - row["nextreal-avif55"].s2;
    r.ba_gap_shipped = row["shipped"].ba - row["nextreal-avif55"].ba;
    rows.push(r);
  }
fs.writeFileSync(
  JSON_OUT,
  JSON.stringify({ generated: new Date().toISOString(), raw: data, matched: rows }, null, 1)
);
module.exports = { rows, data };
if (require.main === module) console.log("rows", rows.length);
