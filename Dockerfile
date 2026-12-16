FROM oven/bun:1-alpine AS base
WORKDIR /app
COPY package.json bun.lock ./
COPY packages ./packages

# Used once per deploy to apply migrations (needs drizzle-kit)
FROM base AS migrate
RUN bun install --frozen-lockfile --ignore-scripts
COPY drizzle.config.ts tsconfig.json ./
COPY src ./src
CMD ["bun", "run", "db:migrate"]

FROM base AS runner
ENV NODE_ENV=production
RUN bun install --frozen-lockfile --production --ignore-scripts
COPY tsconfig.json ./
COPY src ./src
USER bun
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=3s --start-period=20s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:4000/health || exit 1
CMD ["bun", "src/index.ts"]