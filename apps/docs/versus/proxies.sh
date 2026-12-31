#!/bin/bash
# Runs proxies.mjs on the Docker host in DOCKER_HOST, against all five servers on the same three
# cores, with the load on a fourth. Needs photos/ (photos.mjs). From this folder: bash proxies.sh
set -e
cd "$(dirname "$0")"
label="--label dev.owner=versus-proxies"
docker run -d $label --name versus-bench --cpuset-cpus 0,2,4,6 node:24-bookworm sleep infinity
join="$label --network container:versus-bench --pid container:versus-bench --cpuset-cpus 0,2,4"
own="http://127.0.0.1:7200"
docker run -d $join -e PORT=7201 -e TRUSTED_ORIGINS=$own -e ALLOWED_IMAGE_ORIGINS=$own \
  "${MICRO_CACHE:-ghcr.io/fueled-by-donuts/micro-image-cache:latest}"
docker run -d $join -e IMGPROXY_BIND=127.0.0.1:7202 -e IMGPROXY_ALLOW_LOOPBACK_SOURCE_ADDRESSES=true \
  -e IMGPROXY_MAX_SRC_RESOLUTION=100 -e IMGPROXY_FORMAT_QUALITY=avif=50,webp=75,jpeg=75 \
  -e IMGPROXY_AVIF_SPEED=6 darthsim/imgproxy:v4.0.28
docker run -d $join -e PORT=7204 -e IMAGOR_UNSAFE=1 -e VIPS_AVIF_SPEED=6 shumc/imagor:1.11.1
docker run -d $join --name versus-bench-thumbor python:3.13-bookworm sleep infinity
docker exec versus-bench-thumbor sh -c \
  "pip install -q thumbor==7.8.0 pillow-avif-plugin==1.6.0 && printf 'ALLOW_UNSAFE_URL = True\nAVIF_SPEED = 6\n' > /tmp/thumbor.conf"
docker exec -d versus-bench-thumbor sh -c "exec thumbor -i 127.0.0.1 -p 7205 -c /tmp/thumbor.conf"
docker exec versus-bench mkdir -p /versus/results
tar cf - proxies.mjs photos ipx/package.json ipx/package-lock.json | docker exec -i versus-bench tar xf - -C /versus
docker exec versus-bench sh -c "cd /versus/ipx && npm ci --silent"
docker exec -d versus-bench sh -c \
  "cd /versus/ipx && exec taskset -c 0,2,4 node node_modules/ipx/dist/cli.mjs serve --domains 127.0.0.1 --host 127.0.0.1 --port 7203"
sleep 5
docker exec versus-bench taskset -c 6 node /versus/proxies.mjs "${1:-5}"
docker exec versus-bench cat /versus/results/proxies.json > results/proxies.json
docker rm -f $(docker ps -aq --filter label=dev.owner=versus-proxies)
