#!/bin/bash
set -e
cd /out/qm; export PATH=$HOME/.cargo/bin:$PATH; export SHARP=/repo/node_modules/sharp
node scripts/enc-proxy.mjs > enc.log 2>&1
NODE_ENV=production node scripts/next-real-all.cjs /repo/apps/docs > next.log 2>&1
node scripts/decode.cjs > decode.log 2>&1
cat > score1.sh <<'X'
#!/bin/bash
f=$1; d=$(dirname $f); b=${f%.dec.png}
[ -s $b.s2 ] && [ -s $b.ba ] && exit 0
ssimulacra2_rs image $d/ref.png $f | sed "s/Score: //" > $b.s2
butteraugli --json $d/ref.png $f | sed -n 's/.*"pnorm_3": \([0-9.e-]*\).*/\1/p' > $b.ba
X
chmod +x score1.sh
find out -name '*.dec.png' | xargs -P 16 -n 1 ./score1.sh
node scripts/analyse.cjs out scores.json > analyse.log
node scripts/report.cjs > report.md
node scripts/both-tables.cjs > both-tables.txt
echo done > DONE
