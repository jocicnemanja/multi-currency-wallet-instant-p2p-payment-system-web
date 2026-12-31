FROM node:22-alpine AS build
WORKDIR /app

RUN npm install -g pnpm@10.6.5

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY apps/web/package.json apps/web/package.json
COPY apps/admin-app/package.json apps/admin-app/package.json
COPY packages/config/package.json packages/config/package.json
COPY packages/money/package.json packages/money/package.json
COPY packages/platform/package.json packages/platform/package.json
COPY packages/sdk/package.json packages/sdk/package.json
COPY packages/ui/package.json packages/ui/package.json

RUN pnpm install --frozen-lockfile

COPY . .

ARG VITE_API_BASE_URL=/api
ARG VITE_ENABLE_MOCKS=false
ARG VITE_DEFAULT_LOCALE=en-US
ARG VITE_DEFAULT_TIMEZONE=UTC

ENV VITE_API_BASE_URL=${VITE_API_BASE_URL} \
    VITE_ENABLE_MOCKS=${VITE_ENABLE_MOCKS} \
    VITE_DEFAULT_LOCALE=${VITE_DEFAULT_LOCALE} \
    VITE_DEFAULT_TIMEZONE=${VITE_DEFAULT_TIMEZONE}

RUN pnpm turbo run build --filter=@repo/admin-app

FROM caddy:2-alpine AS runtime
ARG VITE_ENABLE_MOCKS=false
COPY apps/admin-app/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/apps/admin-app/dist /srv
RUN if [ "$VITE_ENABLE_MOCKS" != "true" ]; then rm -f /srv/mockServiceWorker.js; fi

EXPOSE 8080
