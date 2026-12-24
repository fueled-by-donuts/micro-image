#!/bin/bash
# next/image with AVIF on: same page built with images.formats set, next-image row only.
cd /repo/apps/docs
cp next.config.js /out/next.config.orig.js
node -e "
const fs=require('fs');let s=fs.readFileSync('next.config.js','utf8');
s=s.replace('reactStrictMode: true,', 'reactStrictMode: true,\n  images: { formats: [\"image/avif\", \"image/webp\"] },');
fs.writeFileSync('next.config.js',s);"
grep -n "formats" next.config.js
cd /repo && npm run build -w @micro-image/docs > /out/b.build.log 2>&1 || { echo build failed; exit 1; }
export VIPS_CONCURRENCY=1 BENCH_PROXY_RUNNING=1 BENCH_OUT=/out/b BENCH_STRATEGIES=next-image
date -u > /out/b.start
npm run benchmark -w @micro-image/docs > /out/b.log 2>&1
echo "exit=$?" >> /out/b.log
cp /out/next.config.orig.js /repo/apps/docs/next.config.js
npm run build -w @micro-image/docs > /out/b.rebuild.log 2>&1
date -u > /out/b.end
