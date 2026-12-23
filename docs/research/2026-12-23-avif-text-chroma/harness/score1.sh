#!/bin/bash
# score1.sh <file.dec.png>: SSIMULACRA2 to <base>.s2, butteraugli 3-norm to <base>.ba, against ref.png.
f=$1; d=$(dirname $f); b=${f%.dec.png}
[ -s $b.s2 ] && [ -s $b.ba ] && exit 0
ssimulacra2_rs image $d/ref.png $f | sed "s/Score: //" > $b.s2.tmp && mv $b.s2.tmp $b.s2
butteraugli --json $d/ref.png $f | sed -n 's/.*"pnorm_3": \([0-9.e-]*\).*/\1/p' > $b.ba.tmp && mv $b.ba.tmp $b.ba
