# syntax=docker/dockerfile:1.7
# Build context: repository root  →  docker build -f apps/api/Dockerfile .

FROM node:22-alpine AS base
RUN apk add --no-cache openssl
WORKDIR /app

# ── Install all dependencies (cached unless manifests change) ────────────────
FROM base AS deps
COPY package.json package-lock.json* ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN if [ -f package-lock.json ]; then npm ci --ignore-scripts; else npm install --ignore-scripts; fi

# ── Build shared contracts + API ─────────────────────────────────────────────
FROM deps AS build
COPY tsconfig.base.json ./
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN npm run build -w @taskflow/shared && npm run build -w @taskflow/api

# ── Production dependencies only ─────────────────────────────────────────────
FROM base AS prod-deps
COPY package.json package-lock.json* ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY apps/api/prisma apps/api/prisma
RUN npm install --omit=dev --ignore-scripts -w @taskflow/api -w @taskflow/shared \
  && npx prisma generate --schema apps/api/prisma/schema.prisma \
  && npm cache clean --force

# ── Runtime image ────────────────────────────────────────────────────────────
FROM base AS runtime
ENV NODE_ENV=production
COPY --from=prod-deps --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/packages/shared/package.json ./packages/shared/
COPY --from=build --chown=node:node /app/packages/shared/dist ./packages/shared/dist
COPY --from=build --chown=node:node /app/apps/api/package.json ./apps/api/
COPY --from=build --chown=node:node /app/apps/api/dist ./apps/api/dist
COPY --from=build --chown=node:node /app/apps/api/prisma ./apps/api/prisma

USER node
EXPOSE 4000
HEALTHCHECK --interval=15s --timeout=3s --start-period=20s \
  CMD wget -qO- http://localhost:4000/health || exit 1

# Apply pending migrations, then start the server.
CMD ["sh", "-c", "npx prisma migrate deploy --schema apps/api/prisma/schema.prisma && node apps/api/dist/server.js"]
