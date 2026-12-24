#!/bin/bash
# same as dec23/cpu2.sh; the micro-image server is the Rust container on 4000 (pid $1)
mkdir -p /out/cpu/fx; cd /repo && npx vite-node /harness/genfx.ts /out/cpu/fx
taskset -c 6 node /harness/origin-unique.mjs /out/cpu/fx 7000 & OR=$!
sleep 1
curl -s -o /dev/null -w "ours %{http_code} %{content_type}\n" "http://127.0.0.1:4000/cache?image=http://127.0.0.1:7000/synth.jpg%3Fv%3Dprobe&width=400"
curl -s -o /dev/null -w "imgp %{http_code} %{size_download}\n" "http://127.0.0.1:8080/insecure/rs:fit:400:0/plain/http://127.0.0.1:7000/synth.jpg%3Fv%3Dprobe@avif"
for r in 1 2 3; do START=$((r * 100000000)) bash /harness/run2.sh /out/cpu/r$r.jsonl $1 > /dev/null; done
kill $OR; echo done > /out/cpu/DONE
