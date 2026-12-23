# Builds the libvips replacement described in build.sh and exports only the .so.
#   docker build --platform=linux/amd64 --output=. apps/cache/libvips
#
# The base decides the oldest glibc the result runs on. Keep it at or below the glibc of
# the host that runs the proxy.
FROM node:24-bookworm AS build
RUN apt-get update && apt-get install -y --no-install-recommends \
    autoconf automake cmake gettext git gperf jq libssl-dev libtool nasm patch pkgconf python3-pip xz-utils \
  && pip3 install --break-system-packages --ignore-installed 'meson==1.13.1' ninja
ENV RUSTUP_HOME=/usr/local/rustup CARGO_HOME=/usr/local/cargo PATH=/usr/local/cargo/bin:$PATH
RUN curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs \
    | sh -s -- -y --no-modify-path --profile minimal --default-toolchain nightly \
  && cargo install cargo-c --locked
COPY build.sh /build.sh
RUN /build.sh

FROM scratch
COPY --from=build /out/ /
