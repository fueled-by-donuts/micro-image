#!/bin/bash
# setup.sh: inside the bench container (node:24-bookworm), with this repo's files in /repo.
# Installs what the harness and the two Node servers need, and builds the Next.js app.
set -e
apt-get update -qq && apt-get install -y -qq --no-install-recommends iproute2 fonts-dejavu-core > /dev/null
cd /repo && echo '{"type":"module"}' > package.json && npm i --silent sharp@0.35.3
mkdir -p /servers/pages && cd /servers && echo '{}' > package.json
npm i --silent next@16.2.12 react@19.2.8 react-dom@19.2.8 ipx@4.1.0
echo 'export default () => null' > pages/index.js
cat > next.config.js <<'C'
module.exports = {
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [400, 800, 1200],
    qualities: [75],
    dangerouslyAllowLocalIP: true,
    remotePatterns: [{ protocol: "http", hostname: "127.0.0.1" }],
  },
};
C
npx next build > /dev/null
node -p "['next','ipx','sharp'].map(p=>p+' '+require('/servers/node_modules/'+p+'/package.json').version).join(', ')"
node /repo/docs/research/2026-12-27-comparison-faster-libraries/harness/sources.mjs /sources
