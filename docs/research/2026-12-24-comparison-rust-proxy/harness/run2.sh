#!/bin/bash
# usage: run2.sh <outfile> <node_pid>; servers: node (apps/cache on 4000), imgp (docker on 8080)
S=$(dirname $0); OUT=$1; O=http://127.0.0.1:7000; L="taskset -c 6 $S/load/load"
NODE_PID=$2; IMGP_PID=$(pgrep -x imgproxy | head -1)
cpu() { awk '{print $14+$15}' /proc/$1/stat; }
rss() { awk '/VmHWM/{print $2}' /proc/$1/status; }
url() { local f=""; [ "$3" != jpg ] && [ "$3" != png ] && f="&format=$3"
  case $1 in
    node) echo "http://127.0.0.1:4000/cache?image=$O/$2$5&width=$4$f";;
    imgp) echo "http://127.0.0.1:8080/insecure/rs:fit:$4:0/plain/$O/$2$5@$3";;
  esac; }
start=${START:-$((RANDOM*100000))}
bench() { local before=$(cpu $2)
  local r=$($L -url "$8" -c $5 -n $6 -w $7 -start $start -label "$1|$3|$4"); start=$((start+100000))
  local after=$(cpu $2)
  echo "$r" | jq -c --arg cpu "$(( (after-before)*10 ))" --arg rss "$(rss $2)" --argjson n $6 --argjson w $7 \
    '. + {server: (.label|split("|")[0]), scenario: (.label|split("|")[1]), mode: (.label|split("|")[2]), cpu_ms_per_req: (($cpu|tonumber)/($n+$w)), rss_hwm_kb: ($rss|tonumber)}' | tee -a $OUT; }
for sc in "synth.jpg 400 jpg" "synth.jpg 400 webp" "synth.jpg 400 avif" "synth.png 400 png" "photo.jpg 1200 jpg" "photo.jpg 1200 webp"; do
  set -- $sc; name="$1->$2w $3"
  if [ $1 = photo.jpg ]; then N1=20; NT=60; else N1=40; NT=240; fi
  for srv in node imgp; do
    pid=$([ $srv = node ] && echo $NODE_PID || echo $IMGP_PID)
    cold=$(url $srv $1 $3 $2 "%3Fv%3D{n}")
    bench $srv $pid "$name" cold-c1 1 $N1 3 "$cold"
    bench $srv $pid "$name" cold-c3 3 $NT 3 "$cold"
  done
done
