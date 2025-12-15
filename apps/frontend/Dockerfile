# Frontend (Next.js) Dockerfile
FROM node:22-alpine AS builder
WORKDIR /app

RUN corepack enable && corepack prepare pnpm@9.12.3 --activate

COPY package.json pnpm-workspace.yaml ./
COPY apps ./apps

RUN pnpm -C apps/frontend install --frozen-lockfile=false \
 && pnpm -C apps/frontend build

FROM node:22-alpine AS runner
WORKDIR /app/apps/frontend
ENV NODE_ENV=production

COPY --from=builder /app /app

EXPOSE 3000
CMD ["node", "node_modules/next/dist/bin/next", "start", "-p", "3000"]
