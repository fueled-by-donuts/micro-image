// CPU per AVIF encode from raw pixels through the sharp build at argv[2]; one warm-up, then argv[5] runs.
const [, , mod, name, reps] = process.argv;
const sharp = require(mod),
  fs = require("fs");
sharp.concurrency(+process.env.CONC || 1);
sharp.cache(false);
const l = fs
  .readFileSync("/w/refs/list.tsv", "utf8")
  .split("\n")
  .map((x) => x.split("\t"))
  .find((x) => x[0] === name);
const d = fs.readFileSync(`/w/refs/${name}.rgb`),
  raw = { width: +l[1], height: +l[2], channels: 3 };
(async () => {
  let b;
  const e = () =>
    sharp(d, { raw }).avif({ quality: 50, effort: 3, chromaSubsampling: "4:2:0" }).toBuffer();
  await e();
  const c = process.cpuUsage(),
    t = process.hrtime.bigint();
  for (let i = 0; i < +reps; i++) b = await e();
  const u = process.cpuUsage(c);
  console.log(
    ((u.user + u.system) / 1e3 / reps).toFixed(2),
    (Number(process.hrtime.bigint() - t) / 1e6 / reps).toFixed(2),
    b.length,
    require("crypto").createHash("sha256").update(b).digest("hex").slice(0, 12)
  );
})();
