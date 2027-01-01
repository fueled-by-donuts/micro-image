# The vs pages' recordings

One page, built with every tool the site compares micro-image with, then recorded: its HTML, its
scripts, and every photo a browser can ask for, as the tool's own server answered. The site plays
the recordings back at `/versus-live/<id>` (`src/pages/api/versus/[...path].ts`), so a reader loads
each tool's real output from the same server over the same connection.

| Folder or file                   | What it is                                                             |
| -------------------------------- | ---------------------------------------------------------------------- |
| `scene.mjs`                      | The page every tool renders: its text, CSS and `sizes`                 |
| `vite/` `next/` `astro/` `nuxt/` | The apps, one page for each tool                                       |
| `ipx/` `openimg/`                | The two image servers that run on Node                                 |
| `record.sh`, `record.mjs`        | Build, serve and record every page into `recordings/`                  |
| `measure.mjs`                    | Load times in three browsers, into `results/<browser>.json`            |
| `quality.mjs`                    | SSIMULACRA2 scores of the large photos, into `results/quality.json`    |
| `proxies.sh`, `proxies.mjs`      | CPU, wait and memory of the image servers, into `results/proxies.json` |

The pages read their numbers from `results/`, so a new run changes the tables, the figures and the
numbers in the text. Read the text again after a run: a sentence can stop being true.

## Run it again

It needs a Docker host on amd64, and `ssimulacra2` for the scores. From this folder:

```sh
cp ../public/neom-bA32w6lebJg-unsplash.jpg photo.jpg
label="--label dev.owner=versus"
docker run -d $label --name versus node:24-bookworm sleep infinity
join="$label --network container:versus"
docker run -d $join -e PORT=4100 -e TRUSTED_ORIGINS=http://127.0.0.1:7100 \
  -e ALLOWED_IMAGE_ORIGINS=http://127.0.0.1:7100 ghcr.io/fueled-by-donuts/micro-image-cache
docker run -d $join -e IMGPROXY_BIND=127.0.0.1:7120 -e IMGPROXY_AUTO_AVIF=true \
  -e IMGPROXY_AUTO_WEBP=true -e IMGPROXY_ALLOW_LOOPBACK_SOURCE_ADDRESSES=true \
  -e IMGPROXY_MAX_SRC_RESOLUTION=100 darthsim/imgproxy:v4.0.28
docker run -d $join -e PORT=7121 -e IMAGOR_UNSAFE=1 -e IMAGOR_AUTO_AVIF=1 -e IMAGOR_AUTO_WEBP=1 \
  shumc/imagor:1.11.1
docker run -d $join --name versus-thumbor python:3.13-bookworm sleep infinity
docker cp thumbor.conf versus-thumbor:/tmp/thumbor.conf
docker exec versus-thumbor pip install thumbor==7.8.0 pillow-avif-plugin==1.6.0
docker exec -d versus-thumbor thumbor -i 127.0.0.1 -p 7122 -c /tmp/thumbor.conf

docker cp . versus:/versus
docker exec versus bash /versus/record.sh
docker cp versus:/versus/recordings - | tar xf -
```

`record.sh` installs the published packages. To record a build that is not on npm, copy the tarballs
of `npm pack` into the container and name them in `MICRO_IMAGE`, `MICRO_NEXT`,
`MICRO_ASTRO` and `MICRO_VUE`.

To add a tool to the recordings without a new run of the others, start its server and set
`ONLY=<id>,<id>` for `record.mjs` and `measure.mjs`. The browsers must be the versions in
`results/`, or `measure.mjs` stops.

For the load times, in the same container:

```sh
npm install --prefix /opt/browsers playwright-core && ln -s /opt/browsers/node_modules /node_modules
npx --prefix /opt/browsers playwright-core install --with-deps chromium firefox webkit
openssl req -x509 -newkey rsa:2048 -nodes -keyout key.pem -out cert.pem -days 30 -subj /CN=localhost
KEY=key.pem CERT=cert.pem node measure.mjs chromium # then firefox, then webkit
```

Then `node quality.mjs`, with `sharp` installed, and `bash proxies.sh`. Remove the containers with
`docker rm -f $(docker ps -aq --filter label=dev.owner=versus)`.
