// What the 1900px file scores when Chrome, sharp and Pillow enlarge it, on the photos and files of
// ../2026-12-31-widths-above-1900.   CHROME=<binary> node enlarge-chrome.mjs <that folder>/scratch
import { createRequire } from "node:module";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
const sharp = createRequire(new URL("../../../../apps/cache/package.json", import.meta.url))(
  "sharp"
);
const R = process.argv[2];
const sc = (a, b) =>
  Number(execFileSync("ssimulacra2", [a, b]).toString().trim().split("\n").at(-1));
const CH = process.env.CHROME;
const prof = process.cwd() + "/prof";
const added = [2000, 2200, 2400, 2600, 2800, 3000, 3200, 3400, 3600, 3840];
const out = [];
for (const ph of ["architecture", "food", "landscapes", "neom-bA32w6lebJg-unsplash", "sports"])
  for (const need of [2000, 2560, 2880, 3456, 3840]) {
    const i = await sharp(`${R}/src/${ph}.jpg`)
      .resize({ width: need })
      .toColourspace("srgb")
      .png()
      .toFile("o.png");
    const H = i.height - (i.height % 2);
    await sharp("o.png")
      .extract({ left: 0, top: 0, width: need, height: H })
      .png()
      .toFile("oc.png");
    const r = { ph, need };
    const wide = added.find((x) => x >= need);
    for (const [k, w] of [
      ["b", 1900],
      ["a", wide],
    ]) {
      const f = `${R}/variants/${ph}.jpg-${w}.avif`;
      fs.writeFileSync(
        "p.html",
        `<body style="margin:0;overflow:hidden"><img src="file://${f}" style="display:block;width:${need / 2}px;height:${i.height / 2}px">`
      );
      fs.rmSync("c.png", { force: true });
      execFileSync(
        CH,
        [
          "--headless",
          "--disable-gpu",
          "--hide-scrollbars",
          "--force-color-profile=srgb",
          "--allow-file-access-from-files",
          `--user-data-dir=${prof}`,
          "--force-device-scale-factor=2",
          `--window-size=${need / 2},${H / 2}`,
          `--screenshot=${process.cwd()}/c.png`,
          `file://${process.cwd()}/p.html`,
        ],
        { stdio: "ignore" }
      );
      const m = await sharp("c.png").metadata();
      if (m.width !== need || m.height !== H)
        throw new Error(`size ${m.width}x${m.height} want ${need}x${H}`);
      await sharp("c.png").removeAlpha().png().toFile("cc.png");
      r["chrome_" + k] = sc("oc.png", "cc.png");
      await sharp(f)
        .resize(need, i.height, { fit: "fill" })
        .extract({ left: 0, top: 0, width: need, height: H })
        .removeAlpha()
        .png()
        .toFile("sh.png");
      r["sharp_" + k] = sc("oc.png", "sh.png");
      await sharp(f).removeAlpha().png().toFile("f.png");
      execFileSync("python3", [
        "-c",
        `from PIL import Image;Image.open("f.png").convert("RGB").resize((${need},${i.height}),Image.LANCZOS).crop((0,0,${need},${H})).save("pi.png")`,
      ]);
      r["pil_" + k] = sc("oc.png", "pi.png");
    }
    out.push(r);
    console.log(JSON.stringify(r));
  }
fs.writeFileSync("chrome.json", JSON.stringify(out));
const med = (l) => l.toSorted((a, b) => a - b)[l.length >> 1].toFixed(1);
for (const n of [2000, 2560, 2880, 3456, 3840]) {
  const x = out.filter((r) => r.need === n);
  console.log(
    n,
    Object.keys(x[0])
      .slice(2)
      .map((k) => k + " " + med(x.map((r) => r[k])))
      .join("  ")
  );
}
