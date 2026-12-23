# Bench image for the AVIF chroma study. Scorers, sharp 0.35.3 (micro-image's), Next 16.2.12
# (next/image's encoder, its own sharp 0.34.5), and henc: libheif 1.23.1 + libaom 3.14.1 with
# libsharpyuv, for the chroma-downsampling option sharp cannot reach.
FROM node:24-bookworm
RUN apt-get update && apt-get install -y --no-install-recommends cmake ninja-build nasm util-linux procps
RUN curl -sSf https://sh.rustup.rs | sh -s -- -y --profile minimal
ENV PATH=/root/.cargo/bin:$PATH
RUN cargo install ssimulacra2_rs@0.5.2 --no-default-features --locked && cargo install butteraugli-cli@0.9.3 --locked && ls /root/.cargo/bin
WORKDIR /w
RUN mkdir sharp && cd sharp && npm init -y >/dev/null && npm install sharp@0.35.3 && node -e "console.log(require('sharp').versions)"
RUN mkdir next && cd next && npm init -y >/dev/null && npm install next@16.2.12 react react-dom
RUN git clone -q --depth 1 -b v3.14.1 https://aomedia.googlesource.com/aom /w/src-lib/aom \
 && git clone -q --depth 1 -b v1.6.0 https://github.com/webmproject/libwebp /w/src-lib/libwebp \
 && git clone -q --depth 1 -b v1.23.1 https://github.com/strukturag/libheif /w/src-lib/libheif
COPY build-libs.sh henc.cc /w/h/
RUN bash /w/h/build-libs.sh
LABEL dev.owner=micro-image-text-chroma
