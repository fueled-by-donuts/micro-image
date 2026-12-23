// Usage: node analyse.cjs <raw dir>   (reads out-src.json, out-holdsrc.json, out-thr.json,
// features.json, cpu.tsv and the two earlier runs' scores; prints every table in the README)
const fs = require("fs"),
  path = require("path");
const RAW = process.argv[2];
const J = (f) => JSON.parse(fs.readFileSync(path.join(RAW, f), "utf8"));
const src = J("out-src.json"),
  hold = J("out-holdsrc.json");
const all = { ...src, ...hold };
const TEXT = new Set([
  "flat-graphic-text",
  "ui-text-light",
  "ui-dark",
  "saturated-gradient-graphic",
]);
const group = (n) => (TEXT.has(n) || n.startsWith("shot-") ? "graphics" : "photos");
const med = (a) => {
  const s = a.filter(Number.isFinite).sort((x, y) => x - y),
    n = s.length;
  return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : NaN;
};
const fx = (x, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : "–");

// Bytes an option family needs to reach `target`, by log-bytes interpolation on its Pareto frontier.
// cens '>' = not reached even at q100 (bytes = its largest file); '<' = beaten by its smallest file.
function bytesAt(row, prefix, metric, target) {
  const pts = Object.entries(row)
    .filter(([k]) => k.startsWith(prefix + "-q"))
    .map(([, v]) => ({ b: v.bytes, s: metric === "s2" ? v.s2 : -v.ba }))
    .filter((p) => Number.isFinite(p.s))
    .sort((a, b) => a.b - b.b);
  const fr = [];
  for (const p of pts) if (!fr.length || p.s > fr[fr.length - 1].s) fr.push(p);
  const t = metric === "s2" ? target : -target;
  if (t > fr[fr.length - 1].s) return { bytes: fr[fr.length - 1].b, cens: ">" };
  if (t <= fr[0].s) return { bytes: fr[0].b, cens: t < fr[0].s ? "<" : "" };
  for (let i = 1; i < fr.length; i++)
    if (t <= fr[i].s) {
      const a = fr[i - 1],
        c = fr[i],
        x = (t - a.s) / (c.s - a.s);
      return {
        bytes: Math.exp(Math.log(a.b) + x * (Math.log(c.b) - Math.log(a.b))),
        cens: "",
        slope: (c.s - a.s) / Math.log(c.b / a.b),
      };
    }
}
const cases = (d) =>
  Object.entries(d).flatMap(([n, ws]) => Object.entries(ws).map(([W, row]) => ({ n, W: +W, row })));
const out = [];
const P = (...a) => out.push(a.join(""));

// ---------- 1. Is 1.53x -> 1.79x real? ----------
P(
  "## 1. flat-graphic-text and ui-text-light: 4:2:0 bytes to reach next/image AVIF, ÷ next bytes\n"
);
// out-thr.json (sharp's default threads) is byte-identical to one thread: sharp runs one libvips
// thread on glibc unless MALLOC_ARENA_MAX is set. out-thr2.json sets it, giving 32 threads.
const d03 = J("dec03/scores.json").raw,
  d23 = J("dec23/scores.json").raw,
  thr = J("out-thr2.json"),
  thr0 = J("out-thr.json");
P(
  "| image | width | Dec 3 arm64 | Dec 23 x86 | today x86, 1 thread | today x86, 32 threads | next score Dec 3 / Dec 23 / today | 4:2:0 at q100 | score per doubling of bytes at the target |"
);
P("|---|---:|---:|---:|---:|---:|---|---:|---:|");
for (const n of ["flat-graphic-text", "ui-text-light"])
  for (const W of ["1920", "1200", "828", "640", "256"]) {
    const r = (raw, pre, nextId, row2) => {
      const row = raw[n][W],
        t = (row2 ?? row)[nextId];
      const m = bytesAt(row, pre, "s2", t.s2);
      return { s: (m.cens === ">" ? ">" : "") + fx(m.bytes / t.bytes) + "×", m, t };
    };
    const a = r(d03, "ours420", "nextreal-avif55"),
      b = r(d23, "ours420", "nextreal-avif55");
    const c = r(src, "s420", "next-avif55"),
      e = r(thr, "s420", "next-avif55", thr[n][W]);
    P(
      `| ${n} | ${W} | ${a.s} | ${b.s} | ${c.s} | ${e.s} | ${fx(a.t.s2, 1)} / ${fx(b.t.s2, 1)} / ${fx(c.t.s2, 1)} | ${fx(src[n][W]["s420-q100"].s2, 1)} | ${fx((c.m.slope ?? NaN) * Math.LN2, 2)} |`
    );
  }
// score shift at equal q, thread vs one thread and arm (Dec 3) vs x86 one thread
const shift = (A, B, pa, pb) => {
  const d = [];
  for (const n of ["flat-graphic-text", "ui-text-light"])
    for (const W of Object.keys(B[n]))
      for (let q = 30; q <= 100; q += 2) {
        const x = A[n]?.[W]?.[`${pa}-q${q}`],
          y = B[n][W][`${pb}-q${q}`];
        if (x && y) d.push({ ds: y.s2 - x.s2, db: y.bytes / x.bytes - 1 });
      }
  return d;
};
for (const [label, d] of [
  ["sharp default threads − 1 thread (x86)", shift(src, thr0, "s420", "s420")],
  ["32 threads − 1 thread (x86)", shift(src, thr, "s420", "s420")],
  ["x86 1 thread − arm64 Dec 3", shift(d03, src, "ours420", "s420")],
  ["Dec 23 − today (same machine and settings)", shift(src, d23, "s420", "ours420")],
]) {
  const ad = d.map((x) => Math.abs(x.ds));
  P(
    `\n${label}: n ${d.length}, median |Δ SSIMULACRA2| ${fx(med(ad))}, p90 ${fx(ad.sort((a, b) => a - b)[Math.floor(ad.length * 0.9)])}, median bytes ${fx(100 * med(d.map((x) => x.db)), 1)}%`
  );
}

// ---------- 2. options at equal score ----------
const fam = [
  ["s444", "4:4:4"],
  ["s420ssim", "4:2:0 tune ssim"],
  ["s444ssim", "4:4:4 tune ssim"],
  ["hsy420", "4:2:0 sharp-YUV (vs henc average)"],
];
function compare(set, metric, targetOf) {
  const res = {};
  for (const { n, W, row } of cases(set)) {
    const t = targetOf(row)[metric];
    for (const [f] of [["s420"], ...fam]) {
      const base = f === "hsy420" ? "havg420" : "s420";
      const m = bytesAt(row, f, metric, t),
        b = bytesAt(row, base, metric, t);
      (res[f] ??= []).push({
        n,
        W,
        g: group(n),
        ratio: m.bytes / b.bytes,
        cens: m.cens,
        bcens: b.cens,
        vsNext: m.bytes / row["next-avif55"].bytes,
      });
    }
  }
  return res;
}
function famTable(title, set, targetOf) {
  P(`\n### ${title}\n`);
  P(
    "| option | metric | photos median | photos worst | graphics median | graphics worst | all median | not reached (option / 4:2:0) |"
  );
  P("|---|---|---:|---:|---:|---:|---:|---|");
  for (const metric of ["s2", "ba"]) {
    const r = compare(set, metric, targetOf);
    for (const [f, label] of fam) {
      const xs = r[f].filter((x) => !x.cens && !x.bcens),
        ph = xs.filter((x) => x.g === "photos"),
        gr = xs.filter((x) => x.g === "graphics");
      const worst = (a) => {
        const w = a.reduce((m, x) => (!m || x.ratio > m.ratio ? x : m), null);
        return w ? `${fx(w.ratio)}× (${w.n} ${w.W})` : "–";
      };
      const nr =
        r[f].filter((x) => x.cens === ">").length +
        " / " +
        r[f].filter((x) => x.bcens === ">").length;
      P(
        `| ${label} | ${metric === "s2" ? "SSIMULACRA2" : "butteraugli"} | ${fx(med(ph.map((x) => x.ratio)))}× | ${worst(ph)} | ${fx(med(gr.map((x) => x.ratio)))}× | ${worst(gr)} | ${fx(med(xs.map((x) => x.ratio)))}× | ${nr} |`
      );
    }
  }
}
P(
  "\n## 2. Bytes at equal score, ÷ 4:2:0 at the same score (sharp-YUV ÷ the same libheif with average downsampling)"
);
famTable(
  "Target: the score micro-image ships today (4:2:0 q50), main set",
  src,
  (row) => row["s420-q50"]
);
famTable(
  "Target: the score micro-image ships today (4:2:0 q50), held-out set",
  hold,
  (row) => row["s420-q50"]
);
famTable("Target: next/image AVIF score, main set", src, (row) => row["next-avif55"]);
famTable("Target: next/image AVIF score, held-out set", hold, (row) => row["next-avif55"]);

// vs next table for 4:2:0 and 4:4:4 (the triggering metric)
P("\n### Bytes to reach next/image's AVIF score, ÷ next/image's bytes (SSIMULACRA2)\n");
P("| set | option | median | worst | not reached |");
P("|---|---|---:|---:|---:|");
for (const [sn, set] of [
  ["main", src],
  ["held-out", hold],
])
  for (const f of ["s420", "s444"]) {
    const r = compare(set, "s2", (row) => row["next-avif55"])[f];
    const w = r.reduce((m, x) => (!m || x.vsNext > m.vsNext ? x : m), null);
    P(
      `| ${sn} | ${f === "s420" ? "4:2:0" : "4:4:4"} | ${fx(med(r.map((x) => x.vsNext)))}× | ${w.cens === ">" ? ">" : ""}${fx(w.vsNext)}× (${w.n} ${w.W}) | ${r.filter((x) => x.cens === ">").length} / ${r.length} |`
    );
  }

// ---------- 3. fixed settings: 4:4:4 q49 vs 4:2:0 q50 ----------
P("\n## 3. Fixed settings against today's 4:2:0 q50 (bytes ÷, score −)\n");
P(
  "| setting | set | group | n | bytes median | bytes range | Δ SSIMULACRA2 median | Δ SSIMULACRA2 range | Δ butteraugli median |"
);
P("|---|---|---|---:|---:|---|---:|---|---:|");
for (const q of [47, 49, 50])
  for (const [sn, set] of [
    ["main", src],
    ["held-out", hold],
  ])
    for (const g of ["photos", "graphics"]) {
      const xs = cases(set)
        .filter((c) => group(c.n) === g)
        .map(({ row }) => {
          const a = row["s420-q50"],
            b = row[`s444-q${q}`];
          return { r: b.bytes / a.bytes, ds: b.s2 - a.s2, db: b.ba - a.ba };
        });
      if (!xs.length) continue;
      const rr = xs.map((x) => x.r),
        dd = xs.map((x) => x.ds);
      P(
        `| 4:4:4 q${q} | ${sn} | ${g} | ${xs.length} | ${fx(med(rr), 3)}× | ${fx(Math.min(...rr))}–${fx(Math.max(...rr))} | ${fx(med(dd))} | ${fx(Math.min(...dd))} to ${fx(Math.max(...dd))} | ${fx(med(xs.map((x) => x.db)), 3)} |`
      );
    }
// q matching per case
const qm = [];
for (const { row } of cases(all)) {
  const t = row["s420-q50"].s2;
  const m = bytesAt(row, "s444", "s2", t);
  qm.push(m);
}

// ---------- 4. detector ----------
const feat = { ...J("features.json"), ...J("features-hold.json") };
P("\n## 4. Detector: which cases should be 4:4:4?\n");
P("Label: 4:4:4 needs fewer bytes than 4:2:0 to reach the shipped q50 score (SSIMULACRA2).\n");
P(
  "| image | width | set | format | JPEG chroma | chromaLoss | edgeBlocks | 4:4:4 ÷ 4:2:0 at shipped score (s2) | (butteraugli) | 4:4:4 ÷ 4:2:0 at next score (s2) |"
);
P("|---|---:|---|---|---|---:|---:|---:|---:|---:|");
const rows4 = [];
for (const [sn, set] of [
  ["main", src],
  ["held-out", hold],
])
  for (const { n, W, row } of cases(set)) {
    const t = row["s420-q50"],
      tn = row["next-avif55"];
    const a = bytesAt(row, "s444", "s2", t.s2),
      b = bytesAt(row, "s420", "s2", t.s2);
    const a2 = bytesAt(row, "s444", "ba", t.ba),
      b2 = bytesAt(row, "s420", "ba", t.ba);
    const a3 = bytesAt(row, "s444", "s2", tn.s2),
      b3 = bytesAt(row, "s420", "s2", tn.s2);
    const f = feat[n],
      fw = f.widths[W];
    const r = {
      n,
      W,
      sn,
      g: group(n),
      format: f.format,
      jc: f.jpegChroma,
      cl: fw.chromaLoss,
      eb: fw.edgeBlocks,
      ms: fw.ms,
      rs2: a.bytes / b.bytes,
      rba: a2.bytes / b2.bytes,
      rnext: a3.bytes / b3.bytes,
      cnext: b3.cens,
    };
    rows4.push(r);
    P(
      `| ${n} | ${W} | ${sn} | ${r.format} | ${r.jc ?? "–"} | ${fx(r.cl)} | ${fx(r.eb * 100, 2)}% | ${fx(r.rs2, 3)} | ${fx(r.rba, 3)} | ${r.cnext === ">" ? "<" : ""}${fx(r.rnext, 3)} |`
    );
  }
const rules = [
  ["always 4:2:0 (today)", () => false],
  ["always 4:4:4", () => true],
  ["PNG source", (r) => r.format === "png"],
  ["not a 4:2:0 JPEG", (r) => !(r.format === "jpeg" && r.jc === "4:2:0")],
  ...[1, 1.5, 2, 3].map((t) => [`chromaLoss > ${t}`, (r) => r.cl > t]),
  ...[0.002, 0.005, 0.01, 0.02].map((t) => [`edgeBlocks > ${t * 100}%`, (r) => r.eb > t]),
  ...[0.005, 0.01].map((t) => [
    `not a 4:2:0 JPEG and edgeBlocks > ${t * 100}%`,
    (r) => !(r.format === "jpeg" && r.jc === "4:2:0") && r.eb > t,
  ]),
];
P(
  "\n| rule | set | flipped to 4:4:4 | of which 4:4:4 was smaller (precision) | photos flipped | cases where 4:4:4 was smaller and the rule missed | bytes vs today at shipped score, median / worst | at next/image score: median / worst ÷ next |"
);
P("|---|---|---:|---:|---:|---:|---|---|");
for (const [name, fn] of rules)
  for (const sn of ["main", "held-out"]) {
    const xs = rows4.filter((r) => r.sn === sn),
      fl = xs.filter(fn),
      good = fl.filter((r) => r.rs2 < 1);
    const missed = xs.filter((r) => !fn(r) && r.rs2 < 1).length;
    const ratio = xs.map((r) => (fn(r) ? r.rs2 : 1));
    // vs next: bytes to reach next's score under the rule, ÷ next's bytes
    const set = sn === "main" ? src : hold;
    const vn = xs.map((r) => {
      const row = set[r.n][r.W],
        t = row["next-avif55"];
      const m = bytesAt(row, fn(r) ? "s444" : "s420", "s2", t.s2);
      return { v: m.bytes / t.bytes, c: m.cens };
    });
    const wv = vn.reduce((m, x) => (!m || x.v > m.v ? x : m), null);
    P(
      `| ${name} | ${sn} | ${fl.length} / ${xs.length} | ${fl.length ? good.length + " (" + fx((100 * good.length) / fl.length, 0) + "%)" : "–"} | ${fl.filter((r) => r.g === "photos").length} | ${missed} | ${fx(med(ratio), 3)} / ${fx(Math.max(...ratio), 3)} | ${fx(med(vn.map((x) => x.v)))}× / ${wv.c === ">" ? ">" : ""}${fx(wv.v)}× |`
    );
  }
P(
  `\nchromaLoss + edgeBlocks cost in JS: median ${fx(med(rows4.map((r) => r.ms)), 1)} ms, max ${fx(Math.max(...rows4.map((r) => r.ms)), 1)} ms per image`
);

// ---------- 5. CPU ----------
if (fs.existsSync(path.join(RAW, "cpu.tsv"))) {
  const lines = fs
    .readFileSync(path.join(RAW, "cpu.tsv"), "utf8")
    .trim()
    .split("\n")
    .slice(1)
    .map((l) => l.split("\t"));
  const by = {};
  for (const [n, W, o, , ms, b] of lines)
    ((by[`${n}/${W}`] ??= {})[o] ??= []).push({ ms: +ms, b: +b });
  P(
    "\n## 5. Encode CPU, one libvips thread, ÷ 4:2:0 q50 (median per case of the per-round ratio)\n"
  );
  P("| option | photos median | photos range | graphics median | graphics range | total CPU ÷ |");
  P("|---|---:|---|---:|---|---:|");
  for (const o of ["s444-q49", "s444-q50", "s420ssim-q50", "hsy420-q50"]) {
    const base = o.startsWith("h") ? "havg420-q50" : "s420-q50";
    const per = Object.entries(by)
      .filter(([, v]) => v[o])
      .map(([k, v]) => ({
        g: group(k.split("/")[0]),
        r: med(v[o].map((x, i) => x.ms / v[base][i].ms)),
        a: med(v[o].map((x) => x.ms)),
        b: med(v[base].map((x) => x.ms)),
      }));
    const ph = per.filter((x) => x.g === "photos").map((x) => x.r),
      gr = per.filter((x) => x.g === "graphics").map((x) => x.r);
    const tot = per.reduce((s, x) => s + x.a, 0) / per.reduce((s, x) => s + x.b, 0);
    P(
      `| ${o} | ${fx(med(ph))}× | ${fx(Math.min(...ph))}–${fx(Math.max(...ph))} | ${fx(med(gr))}× | ${fx(Math.min(...gr))}–${fx(Math.max(...gr))} | ${fx(tot)}× |`
    );
  }
  const base = Object.values(by).map((v) => med(v["s420-q50"].map((x) => x.ms)));
  P(
    `\n4:2:0 q50 encode CPU per case: median ${fx(med(base), 0)} ms, max ${fx(Math.max(...base), 0)} ms`
  );
}
// identity checks
const idc = cases(all).map(({ row }) => [
  row["s420iq-q50"]?.sha === row["s420-q50"].sha,
  row["havg444-q50"]?.sha === row["s444-q50"].sha,
]);
P(
  `\nIdentity: tune iq = tune auto in ${idc.filter((x) => x[0]).length}/${idc.length}; henc 4:4:4 = sharp 4:4:4 in ${idc.filter((x) => x[1]).length}/${idc.length}`
);
console.log(out.join("\n"));
