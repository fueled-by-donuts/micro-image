# The proxy with everything it needs, for any host that runs containers.
#   docker build -f apps/cache-rust/Dockerfile -t micro-image-cache .
#
# On amd64 it carries the libvips that apps/cache/libvips/build.sh compiles, which takes
# minutes the first time and comes from Docker's layer cache after that. That script knows
# amd64 only, so an arm64 image carries sharp's own library: the same server, slower AVIF.
#
# To export the library alone, for `LIBVIPS_PATH` on the Node server:
#   docker build --platform=linux/amd64 -f apps/cache-rust/Dockerfile --target=libvips-amd64 --output=. .
ARG TARGETARCH

FROM node:24-bookworm-slim AS sharp
WORKDIR /repo
COPY package.json package-lock.json ./
COPY apps/cache-rust/package.json apps/cache-rust/
RUN npm ci --workspace=micro-image-cache-rust --ignore-scripts \
  && mkdir /out && cp node_modules/@img/sharp-libvips-linux-*/lib/libvips-cpp.so* /out/

# The base decides the oldest glibc the library runs on: Debian 12's.
FROM node:24-bookworm AS libvips-build
RUN apt-get update && apt-get install -y --no-install-recommends \
    autoconf automake cmake gettext git gperf jq libssl-dev libtool nasm patch pkgconf python3-pip xz-utils \
  && pip3 install --break-system-packages --ignore-installed 'meson==1.13.1' ninja
ENV RUSTUP_HOME=/usr/local/rustup CARGO_HOME=/usr/local/cargo PATH=/usr/local/cargo/bin:$PATH
RUN curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs \
    | sh -s -- -y --no-modify-path --profile minimal --default-toolchain nightly \
  && cargo install cargo-c --locked
COPY apps/cache/libvips/build.sh /build.sh
RUN /build.sh

FROM scratch AS libvips-amd64
COPY --from=libvips-build /out/ /

FROM scratch AS libvips-arm64
COPY --from=sharp /out/ /

FROM rust:1-bookworm AS server
WORKDIR /repo
COPY --from=sharp /repo/node_modules/@img /repo/node_modules/@img
COPY apps/cache-rust apps/cache-rust
# the library sits beside the binary in the final image
RUN cd apps/cache-rust \
  && RUSTFLAGS="-C link-arg=-Wl,-rpath,/app" cargo build --release --locked

FROM libvips-${TARGETARCH} AS libvips

FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends libstdc++6 && rm -r /var/lib/apt/lists/* \
  && install -d -o nobody /cache
COPY --from=libvips / /app/
COPY --from=server /repo/apps/cache-rust/target/release/micro-image-cache /app/
# A library built for another sharp version has another name, and the server would not start.
RUN if ldd /app/micro-image-cache | grep "not found"; then exit 1; fi
# RENDER: listen on every interface, as the Node server does when this is set.
# VIPS_CONCURRENCY: the server already runs one transform per core. More threads in each
# cost up to 8% CPU and 3% larger AVIFs: docs/research/2026-12-23-encoder-cpu
# MALLOC_MMAP_THRESHOLD_: glibc otherwise keeps the memory of finished transforms. This halves
# what the process settles at under load and costs about 5% CPU per uncached request.
ENV RENDER=1 PORT=4000 VIPS_CONCURRENCY=1 MALLOC_MMAP_THRESHOLD_=131072
EXPOSE 4000
USER nobody
CMD ["/app/micro-image-cache"]
