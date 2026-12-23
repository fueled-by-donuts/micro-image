// Usage: node collect.cjs <out dir> <json>. Gathers bytes, SSIMULACRA2 and butteraugli for every file.
const fs = require("fs"),
  path = require("path");
const [OUT, JSON_OUT] = process.argv.slice(2);
const read = (f) => (fs.existsSync(f) ? parseFloat(fs.readFileSync(f, "utf8")) : NaN);
const data = {};
for (const name of fs.readdirSync(OUT).filter((d) => fs.statSync(path.join(OUT, d)).isDirectory()))
  for (const W of fs.readdirSync(path.join(OUT, name))) {
    const dir = path.join(OUT, name, W),
      row = {};
    for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".avif"))) {
      const id = f.replace(/\.avif$/, ""),
        b = path.join(dir, id);
      row[id] = {
        bytes: fs.statSync(b + ".avif").size,
        s2: read(b + ".s2"),
        ba: read(b + ".ba"),
        sha: require("crypto")
          .createHash("sha256")
          .update(fs.readFileSync(b + ".avif"))
          .digest("hex")
          .slice(0, 16),
      };
    }
    (data[name] ??= {})[W] = row;
  }
fs.writeFileSync(JSON_OUT, JSON.stringify(data));
console.log(
  "cases",
  Object.values(data).reduce((n, w) => n + Object.keys(w).length, 0)
);
