#!/bin/sh
# Starts an image of the proxy and transforms one photo with it. Needs Docker on Linux.
#   apps/cache-rust/smoke.sh <image>        from the repository root
set -e
docker run -d --name proxy --network host -e TRUSTED_ORIGINS=http://127.0.0.1:8000 \
  -e ALLOWED_IMAGE_ORIGINS=http://127.0.0.1:8000 -v cache:/cache -e CACHE_DIR=/cache "$1"
python3 -m http.server 8000 --bind 127.0.0.1 --directory apps/docs/public &
origin=$!
trap 'kill $origin; docker logs proxy; docker rm -f proxy' EXIT
for port in 8000 4000; do
  curl --retry 20 --retry-connrefused --retry-delay 1 -sSf -o /dev/null http://127.0.0.1:$port/
done
proxy='http://127.0.0.1:4000/cache?width=400&image='
curl -sSf -o out.avif -H 'Accept: image/avif' \
  "${proxy}http://127.0.0.1:8000/neom-bA32w6lebJg-unsplash.jpg"
head -c 12 out.avif | grep -a ftypavif
test "$(curl -s -o /dev/null -w '%{http_code}' "${proxy}https://example.com/a.jpg")" = 403
# the disk cache is written after the response
sleep 1
docker exec proxy sh -c 'ls /cache | grep "\.img$"'
