#!/bin/bash
# Starts seven image servers on three cores of the Docker host in DOCKER_HOST, and measures them
# from a fourth. Needs photos/ (see apps/docs/versus/photos.mjs). From this folder: bash servers.sh 5
set -e
cd "$(dirname "$0")"
label="--label dev.owner=market-servers"
docker network create --label dev.owner=market-servers market-servers >/dev/null
docker run -d $label --name market-driver --network market-servers --cpuset-cpus 6 -v /sys/fs/cgroup:/cg:ro -w /w node:24-bookworm sleep infinity >/dev/null
ip=$(docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' market-driver)
own="http://$ip:7200"
run() { name=$1; shift; docker run -d $label --name "market-$name" --network market-servers --network-alias "$name" --cpuset-cpus 0,2,4 "$@"; }
micro=$(run micro -e PORT=4000 -e TRUSTED_ORIGINS=$own -e ALLOWED_IMAGE_ORIGINS=$own ghcr.io/fueled-by-donuts/micro-image-cache:latest)
imgproxy=$(run imgproxy -e IMGPROXY_ALLOW_PRIVATE_SOURCE_ADDRESSES=true -e IMGPROXY_MAX_SRC_RESOLUTION=100 -e IMGPROXY_FORMAT_QUALITY=avif=50,webp=75,jpeg=75 -e IMGPROXY_AVIF_SPEED=6 darthsim/imgproxy:v4.0.28)
weserv=$(run weserv --shm-size=1gb ghcr.io/weserv/images:5.x)
# it refuses private addresses, and the photos come from one
docker exec market-weserv sh -c "sed -i /weserv_deny_ip/d /etc/nginx/nginx.conf && nginx -s reload"
flyimg=$(run flyimg flyimg/flyimg:1.12.13)
optimize=$(run optimize -e "ALLOW_SIZES=100-1920" -e ALLOW_SOURCES=https://example.com -e ALLOW_PRIVATE_SOURCES=$own -e FETCH_MAX_SIZE=60000000 mtsrus/image-optimize:2.0.1)
config() { printf '{"HOST":"0.0.0.0","PORT":"3333","QUALITY":"%s","IMG_PATH":"%s","EXHAUST_PATH":"/opt/exhaust","IMG_MAP":{},"ALLOWED_TYPES":["jpg"],"CONVERT_TYPES":["%s"],"STRIP_METADATA":true,"ENABLE_EXTRA_PARAMS":true}' "$1" "$own" "$2"; }
goid() { docker create $label --name "market-webpgo-$1" --network market-servers --network-alias "webpgo-$1" --cpuset-cpus 0,2,4 webpsh/webp-server-go:0.16.5; }
goavif=$(goid avif); gowebp=$(goid webp)
tmp=$(mktemp -d); config 50 avif > $tmp/config.json; docker cp $tmp/config.json market-webpgo-avif:/etc/config.json; config 75 webp > $tmp/config.json; docker cp $tmp/config.json market-webpgo-webp:/etc/config.json
docker start market-webpgo-avif market-webpgo-webp >/dev/null
imaginary=$(run imaginary -e PORT=9000 h2non/imaginary:1.2.4 -enable-url-source)
printf '{"micro-image":["%s"],"imgproxy":["%s"],"weserv":["%s"],"flyimg":["%s"],"image-optimize":["%s"],"webp-server-go":["%s","%s"],"imaginary":["%s"]}' $micro $imgproxy $weserv $flyimg $optimize $goavif $gowebp $imaginary > ids.json
tar cf - servers.mjs ids.json photos | docker exec -i market-driver tar xf - -C /w
sleep 8
docker exec -e ORIGIN=$ip market-driver node servers.mjs "${1:-5}"
docker cp market-driver:/w/results.json ../raw/servers.json
docker cp market-driver:/w/out ./out
docker rm -f $(docker ps -aq --filter label=dev.owner=market-servers)
docker network rm market-servers
