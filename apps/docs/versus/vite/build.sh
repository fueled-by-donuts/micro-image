#!/bin/bash
# Builds the page once for each tool, with its HTML written ahead of time, as a server would send it.
set -e
cd "$(dirname "$0")"
for variant in micro-image unpic-ipx openimg openimg-sized vite-imagetools; do
  export VARIANT=$variant
  npx vite build --outDir "dist/$variant" --emptyOutDir --logLevel warn
  npx vite build --ssr src/server.jsx --outDir "dist-ssr/$variant" --emptyOutDir --logLevel warn
  node -e '
    const { readFileSync, writeFileSync } = require("fs");
    import(process.cwd() + "/dist-ssr/'$variant'/server.js").then(({ render }) => {
      const file = "dist/'$variant'/index.html";
      writeFileSync(file, readFileSync(file, "utf8").replace("<!--html-->", () => render()));
    });'
done
