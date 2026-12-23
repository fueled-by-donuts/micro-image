// Prepares the references: node refs.cjs <source dir> <out dir>
//
// For every source and for 400 and 1200 px it writes <image>-<width>.rgb and .png (the
// proxy's resize, before the encode), <image>-<width>.sharp.avif (the shipped encode of
// it) and list.tsv. Fails if encoding the raw pixels differs from encoding the resized
// source directly, which would make every later comparison measure the wrong thing.
const fs = require("node:fs");
const path = require("node:path");
const sharp = require("/w/sharp/node_modules/sharp");

sharp.concurrency(1);

const [, , sources, out] = process.argv;
const avif = { quality: 50, effort: 3, chromaSubsampling: "4:2:0" };

(async () => {
  const rows = [];

  for (const file of fs.readdirSync(sources).sort()) {
    for (const width of [400, 1200]) {
      const name = `${path.parse(file).name}-${width}`;
      const resized = sharp(path.join(sources, file))
        .resize({ width, height: 4096, fit: "inside", withoutEnlargement: true })
        .flatten({ background: "#fff" })
        .toColourspace("srgb");
      const { data, info } = await resized.clone().raw().toBuffer({ resolveWithObject: true });
      const encoded = await sharp(data, { raw: info }).avif(avif).toBuffer();

      if (info.channels !== 3 || !encoded.equals(await resized.clone().avif(avif).toBuffer())) {
        throw new Error(`${name}: raw pixels do not encode like the source`);
      }

      fs.writeFileSync(path.join(out, `${name}.rgb`), data);
      fs.writeFileSync(path.join(out, `${name}.sharp.avif`), encoded);
      await sharp(data, { raw: info })
        .png()
        .toFile(path.join(out, `${name}.png`));
      rows.push([name, info.width, info.height].join("\t"));
    }
  }

  fs.writeFileSync(path.join(out, "list.tsv"), `${rows.join("\n")}\n`);
})();
