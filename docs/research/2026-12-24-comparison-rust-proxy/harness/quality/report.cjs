// Build tables for results.md from analyse.cjs output.
const { rows } = require("./analyse.cjs");
const pct = (r) => (r.cens === ">" ? ">" : r.cens === "<" ? "<" : "") + r.ratio.toFixed(2) + "×";
const med = (a) => {
  const s = [...a].sort((x, y) => x - y),
    n = s.length;
  return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
};
const out = [];
const WIDTHS = [1920, 1200, 828, 640, 256];
function summary(metric, key, label) {
  out.push(
    `\n#### ${label}\n`,
    "| width | n | median (≥ = a not-reached case sits at or below it) | worst (image) | best, excluding not-reached (image) | not reached (swept to q100) |",
    "|---|---|---|---|---|---|"
  );
  const all = [];
  for (const W of WIDTHS) {
    const rs = rows
      .filter((r) => r.W === W)
      .map((r) => ({ name: r.name, m: r[`${metric}_${key}`] }));
    if (!rs.length) continue;
    all.push(...rs);
    const worst = rs.reduce((a, b) =>
      b.m.ratio > a.m.ratio || (b.m.cens === ">" && a.m.cens !== ">") ? b : a
    );
    const unc = rs.filter((x) => x.m.cens !== ">");
    const best = unc.reduce((a, b) => (b.m.ratio < a.m.ratio ? b : a));
    const nr = rs.filter((x) => x.m.cens === ">");
    const md = med(rs.map((x) => x.m.ratio)),
      lb = rs.some((x) => x.m.cens === ">" && x.m.ratio <= md) ? "≥" : "";
    out.push(
      `| ${W} | ${rs.length} | ${lb}${md.toFixed(2)}× | ${pct(worst.m)} (${worst.name}) | ${pct(best.m)} (${best.name}) | ${nr.length ? nr.map((x) => x.name).join(", ") : "0"} |`
    );
  }
  const nr = all.filter((x) => x.m.cens === ">").length;
  const amd = med(all.map((x) => x.m.ratio)),
    alb = all.some((x) => x.m.cens === ">" && x.m.ratio <= amd) ? "≥" : "";
  out.push(`| all | ${all.length} | ${alb}${amd.toFixed(2)}× | | | ${nr} |`);
}
for (const [metric, mlabel] of [
  ["s2", "SSIMULACRA2"],
  ["ba", "butteraugli 3-norm"],
]) {
  out.push(`\n### Matched on ${mlabel}: bytes of ours ÷ bytes of theirs at equal score`);
  summary(metric, "ours420_vs_avif", `ours AVIF auto (shipped) vs next AVIF q55 (shipped)`);
  summary(metric, "ours444_vs_avif", `ours AVIF 4:4:4 vs next AVIF q55 (shipped)`);
  summary(metric, "ours420_vs_webp", `ours AVIF auto (shipped) vs next WebP q75 (shipped)`);
  summary(metric, "ours444_vs_webp", `ours AVIF 4:4:4 vs next WebP q75 (shipped)`);
}
out.push("\n### Per image and width (SSIMULACRA2 primary; butteraugli 3-norm in brackets)\n");
out.push(
  "| image | width | next AVIF q55: B / s2 [ba] | next WebP q75: B / s2 [ba] | ours shipped (auto): B / s2 [ba] | 420÷nextAVIF | 444÷nextAVIF | 420÷WebP | 444÷WebP | ba: 420÷nextAVIF | ba: 420÷WebP |"
);
out.push("|---|---|---|---|---|---|---|---|---|---|---|");
for (const r of [...rows].sort((a, b) => a.name.localeCompare(b.name) || b.W - a.W)) {
  const f = (x) => `${x.bytes} / ${x.s2.toFixed(1)} [${x.ba.toFixed(2)}]`;
  out.push(
    `| ${r.name} | ${r.W} | ${f(r.shipped.nextavifq55)} | ${f(r.shipped.nextwebpq75)} | ${f(r.shipped.ours420q50)} | ${pct(r.s2_ours420_vs_avif)} | ${pct(r.s2_ours444_vs_avif)} | ${pct(r.s2_ours420_vs_webp)} | ${pct(r.s2_ours444_vs_webp)} | ${pct(r.ba_ours420_vs_avif)} | ${pct(r.ba_ours420_vs_webp)} |`
  );
}
out.push(
  "\n### Shipped vs shipped: ours shipped (auto) minus next AVIF q55 (4:4:4)\n",
  "| width | median Δ SSIMULACRA2 | min Δ (image) | median Δ butteraugli (+ = ours worse) | median bytes ours÷next |",
  "|---|---|---|---|---|"
);
for (const W of WIDTHS) {
  const rs = rows.filter((r) => r.W === W);
  if (!rs.length) continue;
  const mn = rs.reduce((a, b) => (b.s2_gap_shipped < a.s2_gap_shipped ? b : a));
  out.push(
    `| ${W} | ${med(rs.map((r) => r.s2_gap_shipped)).toFixed(2)} | ${mn.s2_gap_shipped.toFixed(2)} (${mn.name}) | ${med(rs.map((r) => r.ba_gap_shipped)).toFixed(3)} | ${med(rs.map((r) => r.shipped.ours420q50.bytes / r.shipped.nextavifq55.bytes)).toFixed(2)}× |`
  );
}
// Sign flips between metrics
const flips = [];
for (const r of rows)
  for (const k of ["ours420_vs_avif", "ours420_vs_webp", "ours444_vs_avif"])
    if (r[`s2_${k}`].ratio < 1 !== r[`ba_${k}`].ratio < 1)
      flips.push(`${r.name} ${r.W} ${k}: s2 ${pct(r[`s2_${k}`])}, ba ${pct(r[`ba_${k}`])}`);
out.push(
  "\n### Metric disagreements (ratio on opposite sides of 1.00×)\n",
  flips.length ? flips.map((x) => "- " + x).join("\n") : "None."
);
console.log(out.join("\n"));
