# Byte-identity of each build's output to sharp's, over all references. Speed 6 = effort 3.
for b in "$@"; do ok=0; bad=; while read n w h; do /w/h/henc-$b /w/refs/$n.rgb $w $h /tmp/i.avif aom 50 0 speed=6 >/dev/null; cmp -s /tmp/i.avif /w/refs/$n.sharp.avif && ok=$((ok+1)) || bad="$bad $n"; done < /w/refs/list.tsv; echo "$b identical=$ok/20 $bad"; done
