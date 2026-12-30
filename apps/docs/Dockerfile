# The docs site as one container.
#   docker build -f apps/docs/Dockerfile -t micro-image-docs .
FROM node:24-bookworm-slim AS build
WORKDIR /repo
COPY package.json package-lock.json turbo.json ./
COPY apps/cache/package.json apps/cache/
COPY apps/docs/package.json apps/docs/
COPY packages/micro-image-image/package.json packages/micro-image-image/
COPY packages/micro-image-markup/package.json packages/micro-image-markup/
COPY packages/micro-image-tsconfig/package.json packages/micro-image-tsconfig/
RUN npm ci
COPY apps/cache apps/cache
COPY apps/docs apps/docs
COPY packages packages
# Next.js writes these into the pages at build time, so production's values live here.
# Every NEXT_PUBLIC_* in turbo.json needs one.
ARG NEXT_PUBLIC_DOCS_URL=https://micro-image.sirois.xyz
ARG NEXT_PUBLIC_IMAGE_PROXY_URL=https://images.sirois.xyz/cache
ARG NEXT_PUBLIC_IMGPROXY_URL=https://imgproxy.sirois.xyz
RUN npm run build -- --filter='@micro-image/docs^...' \
  && NEXT_OUTPUT=standalone npm run build --workspace=@micro-image/docs

FROM node:24-bookworm-slim
WORKDIR /app
# Next.js writes the images it optimizes to .next/cache, so the files belong to its user.
COPY --from=build --chown=node:node /repo/apps/docs/.next/standalone ./
COPY --from=build --chown=node:node /repo/apps/docs/.next/static apps/docs/.next/static
COPY --from=build --chown=node:node /repo/apps/docs/public apps/docs/public
COPY --chown=node:node apps/docs/scripts/warm-images.mjs apps/docs/scripts/
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
USER node
RUN node apps/docs/scripts/warm-images.mjs
EXPOSE 3000
# Dokploy keeps the old container until this passes, so a broken build never takes over.
HEALTHCHECK --interval=10s --timeout=5s --start-period=20s \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "apps/docs/server.js"]
