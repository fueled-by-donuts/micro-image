/** Prints ms/KB for every cell, and how often micro-image finishes first. */
const fs = require("fs");
const views = ["phone", "laptop", "desktop"],
  layouts = ["full", "column", "grid", "thumb"];
for (const file of process.argv.slice(2)) {
  const { version, out } = JSON.parse(fs.readFileSync(file));
  const at = (v, l, s) => out.find((o) => o.viewport === v && o.layout === l && o.strategy === s);
  const cells = views.flatMap((v) => layouts.map((l) => [v, l]));
  const all = [...new Set(out.map((o) => o.strategy))];
  console.log(`\n## ${file.split("/").pop().replace(".json", "")}, version ${version}\n`);
  console.log(
    `| ms · KB | ${cells.map((c) => c.join(" ")).join(" | ")} |\n|${" --- |".repeat(13)}`
  );
  for (const s of all)
    console.log(
      `| ${s} | ${cells
        .map(([v, l]) => {
          const c = at(v, l, s);
          return `${c.ms} · ${c.kb}`;
        })
        .join(" | ")} |`
    );
  console.log();
  const versus = (a, b) => {
    if (!all.includes(a) || !all.includes(b)) return;
    const d = cells.map(([v, l]) => at(v, l, b).ms - at(v, l, a).ms);
    console.log(
      `- ${a} against ${b}: first in ${d.filter((x) => x > 0).length} of 12, ${Math.min(...d)} to ${Math.max(...d)} ms, median ${d.toSorted((x, y) => x - y)[6]}`
    );
  };
  for (const a of ["micro-image", "micro-image 0.0.8", "micro-image, fixed", "fixed, own domain"])
    for (const b of [
      "micro-image 0.0.8",
      "next/image WebP",
      "next/image AVIF",
      "plain img",
      "unpic",
    ])
      if (a !== b) versus(a, b);
  for (const a of ["Astro: micro-image", "Astro: micro 0.0.8", "Astro: micro, fixed"])
    for (const b of ["Astro: Image WebP", "Astro: Picture AVIF"]) versus(a, b);
  console.log(`- cells that failed: ${out.filter((o) => o.error || o.failed).length}`);
}
