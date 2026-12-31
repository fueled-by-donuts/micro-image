set -e
cd /w
git clone -q --depth 1 https://github.com/fueled-by-donuts/micro-image.git repo
cd repo && git log --oneline -1 && npm ci --silent && npm run build >/w/build.log 2>&1 || { tail -30 /w/build.log; exit 1; }
cp -r apps/docs/.next /w/next-webp
sed -i 's|images: { localPatterns|images: { formats: ["image/avif", "image/webp"], localPatterns|' apps/docs/next.config.js
npm run build -- --force >/w/build-avif.log 2>&1
grep -o '"formats":\[[^]]*\]' apps/docs/.next/required-server-files.json | head -1
mv apps/docs/.next /w/next-avif; git checkout -q apps/docs/next.config.js
mkdir -p /w/pw && cd /w/pw && npm init -y >/dev/null && npm i --silent playwright-core@1.66.1 && npx playwright-core install --with-deps chromium firefox webkit >/w/pw.log 2>&1; tail -3 /w/pw.log
echo SETUP-DONE
