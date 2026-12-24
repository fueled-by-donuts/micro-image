FROM node:24-bookworm
RUN apt-get update && apt-get install -y --no-install-recommends jq golang-go util-linux procps
WORKDIR /repo
COPY repo/ /repo/
RUN npm ci
RUN cd apps/docs && npx playwright-core install --with-deps chromium
RUN npm run build
COPY harness/ /harness/
RUN cd /harness/load && go mod init load && go build -o load .
LABEL dev.owner=micro-image-comparison
