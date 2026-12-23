// Drops luma AC scans from a progressive JPEG decoded at 1/2 or 1/4 and scores the resized result against the full decode. Lossy, unlike jpeg-scans.ts.
const sharp = require("/w/sharp/node_modules/sharp"),
  fs = require("fs"),
  { execFileSync } = require("child_process");
sharp.concurrency(1);
sharp.cache(false);
const T = "/w/src-lib/libjxl/build/tools/ssimulacra2";
function scans(b) {
  let i = 2,
    o = [];
  for (;;) {
    const m = b[i + 1];
    if (m === 0xd9) return { o, end: i };
    const L = b.readUInt16BE(i + 2);
    if (m === 0xda) {
      const n = b[i + 4],
        s = i + 5 + 2 * n;
      let j = i + 2 + L;
      for (;;) {
        j = b.indexOf(255, j);
        if (b[j + 1] !== 0 && !(b[j + 1] >= 0xd0 && b[j + 1] <= 0xd7)) break;
        j += 2;
      }
      o.push({
        a: i,
        z: j,
        c: n === 1 ? b[i + 5] : 0,
        ss: b[s],
        se: b[s + 1],
        ah: b[s + 2] >> 4,
        al: b[s + 2] & 15,
      });
      i = j;
    } else i += 2 + L;
  }
}
const drop = (b, f) => {
  const { o } = scans(b);
  const p = [];
  let k = 0;
  for (const s of o)
    if (s.c === 1 && s.ss > 0 && f(s)) {
      p.push(b.subarray(k, s.a));
      k = s.z;
    }
  p.push(b.subarray(k));
  return Buffer.concat(p);
};
const cpu = async (f) => {
  await f();
  const c = process.cpuUsage();
  let r;
  for (let i = 0; i < 4; i++) r = await f();
  const u = process.cpuUsage(c);
  return [(u.user + u.system) / 4e3, r];
};
(async () => {
  for (const [f, w] of [
    ["neom-landscape.jpg", 1200],
    ["neom-landscape.jpg", 640],
    ["foliage-mtb.jpg", 400],
    ["dirt-texture-mtb.jpg", 400],
    ["foliage-mtb.jpg", 828],
  ]) {
    const b = fs.readFileSync("/w/src/" + f),
      box = { width: w, height: 4096, fit: "inside", withoutEnlargement: true };
    for (const [n, x] of [
      ["full", b],
      ["no last luma bit", drop(b, (s) => s.ah === 1 && s.al === 0)],
      ["no last two luma bits", drop(b, (s) => s.ah > 0)],
    ]) {
      const [c, r] = await cpu(() =>
        sharp(x).resize(box).raw().toBuffer({ resolveWithObject: true })
      );
      const o = `/tmp/ls.png`;
      await sharp(r.data, { raw: r.info }).png().toFile(o);
      if (n === "full") fs.copyFileSync(o, "/tmp/lsref.png");
      const av = await sharp(r.data, { raw: r.info })
        .avif({ quality: 50, effort: 3, chromaSubsampling: "4:2:0" })
        .toBuffer();
      await sharp(av).png().toFile("/tmp/lsa.png");
      const s = (p) => (+execFileSync(T, ["/tmp/lsref.png", p]).toString()).toFixed(2);
      console.log(
        [
          f,
          w,
          n,
          c.toFixed(1) + " ms decode+resize",
          "ssim2 " + s(o),
          "after AVIF " + s("/tmp/lsa.png"),
          av.length + " B",
        ].join(" | ")
      );
    }
  }
})();
