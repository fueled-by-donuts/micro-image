#!/bin/bash
# run.sh: inside the bench container, once the two micro-image containers and imgproxy share its
# network and process namespace. Servers on cores 0, 2 and 4, load and origin on core 6.
cd /servers; export NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
taskset -c 0,2,4 node node_modules/next/dist/bin/next start -p 4002 > /tmp/next.log 2>&1 & export NEXT_PID=$!
taskset -c 0,2,4 node node_modules/ipx/dist/cli.mjs serve --domains 127.0.0.1 --port 4003 > /tmp/ipx.log 2>&1 & export IPX_PID=$!
sleep 4; mkdir -p /out; rm -f /out/results.tsv
taskset -c 6 node /repo/docs/research/2026-12-27-comparison-faster-libraries/harness/bench.mjs /sources /out
echo "exit $?"
kill %1 %2
