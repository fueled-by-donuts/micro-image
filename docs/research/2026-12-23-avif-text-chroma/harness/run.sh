#!/bin/bash
# The whole quality run inside the bench container. /x holds src/, holdsrc/ and this harness.
set -eu
cd /x
P=${P:-28}
date -u +%FT%TZ > T0
# micro-image's settings: one libvips thread (production runs VIPS_CONCURRENCY=1)
# one job per (set, image, width); the sweep skips widths above the source's
for S in src holdsrc; do for n in $(ls $S | sed 's/\.[^.]*$//'); do for W in 1920 1200 828 640 256; do echo $S $n $W; done; done; done |
  xargs -P $P -n 3 sh -c 'ONE_THREAD=1 VIPS_CONCURRENCY=1 node h/sweep.cjs $0 out-$0 $1 main $2' > enc.log 2>&1
# Thread study: the two text images, 4:2:0 sweep, libvips' default threads
for n in flat-graphic-text ui-text-light; do node h/sweep.cjs src out-thr $n threads; done >> enc.log 2>&1
date -u +%FT%TZ > T1
for S in src holdsrc; do NODE_ENV=production node h/next.cjs $S out-$S; done > next.log 2>&1
NODE_ENV=production node h/next.cjs src out-thr >> next.log 2>&1
date -u +%FT%TZ > T2
for O in out-src out-holdsrc out-thr; do node h/decode.cjs $O; done > decode.log 2>&1
find out-src out-holdsrc out-thr -name '*.dec.png' | xargs -P $P -n 1 bash h/score1.sh
date -u +%FT%TZ > T3
for O in out-src out-holdsrc out-thr; do node h/collect.cjs $O $O.json; done
echo done > DONE
