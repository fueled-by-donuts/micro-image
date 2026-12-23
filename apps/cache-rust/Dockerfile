# Build from the repository root: docker build -f apps/cache-rust/Dockerfile .
FROM node:24-bookworm-slim AS libvips
WORKDIR /repo
COPY package.json package-lock.json ./
COPY apps/cache-rust/package.json apps/cache-rust/
RUN npm ci --workspace=micro-image-cache-rust --ignore-scripts

FROM rust:1-bookworm AS build
WORKDIR /repo
COPY --from=libvips /repo/node_modules/@img /repo/node_modules/@img
COPY apps/cache-rust apps/cache-rust
# the library sits beside the binary in the final image
RUN cd apps/cache-rust \
  && RUSTFLAGS="-C link-arg=-Wl,-rpath,/app" cargo build --release --locked \
  && mkdir /app \
  && cp target/release/micro-image-cache /repo/node_modules/@img/sharp-libvips-linux-*/lib/libvips-cpp.so* /app/

FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends libstdc++6 && rm -r /var/lib/apt/lists/*
COPY --from=build /app /app
# listen on every interface, as the Node server does when this is set
ENV RENDER=1 PORT=4000
EXPOSE 4000
USER nobody
CMD ["/app/micro-image-cache"]
