# Backend (NestJS) Dockerfile
FROM node:22-alpine AS builder
WORKDIR /app

# Enable pnpm via corepack
RUN corepack enable && corepack prepare pnpm@9.12.3 --activate

# Copy workspace files
COPY package.json pnpm-workspace.yaml ./
COPY apps ./apps
COPY infra ./infra

# Install and build backend
RUN pnpm -C apps/backend install --frozen-lockfile=false \
 && pnpm -C apps/backend exec prisma generate \
 && pnpm -C apps/backend exec tsc -p tsconfig.build.json

FROM node:22-slim AS runner
WORKDIR /app
ENV NODE_ENV=production

# Copy built workspace from builder (simple approach to keep node_modules resolution intact)
COPY --from=builder /app /app
 
# 安装 OpenSSL（将拉取 libssl3）以匹配 debian-openssl-3.0.x 运行时
RUN apt-get update -y \
 && apt-get install -y --no-install-recommends openssl libssl3 ca-certificates \
 && rm -rf /var/lib/apt/lists/*
RUN cd /app/apps/backend && npx prisma generate || true

EXPOSE 3001
CMD ["node", "apps/backend/dist/src/main.js"]
