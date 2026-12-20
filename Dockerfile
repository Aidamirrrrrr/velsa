FROM node:24-slim AS base
WORKDIR /app
RUN mkdir -p /data /snapshot && chown node:node /data /snapshot && chmod 0700 /snapshot

FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

FROM deps AS builder
COPY . .
ENV DATABASE_URL=file:/tmp/velsa-build.sqlite
ENV NEXT_TELEMETRY_DISABLED=1
RUN npx prisma generate
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_VELSA_PHONE
ARG NEXT_PUBLIC_VELSA_EMAIL
ARG NEXT_PUBLIC_VELSA_SOCIALS
RUN npm run build

FROM deps AS migration-full
COPY . .
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
USER node
CMD ["./node_modules/.bin/prisma", "migrate", "deploy"]

FROM deps AS migration-deps
RUN --network=none <<'SH'
set -eu
node --input-type=commonjs <<'JS'
const fs = require("node:fs");
const pkg = require("./package.json");
const { dotenv, "better-sqlite3": sqlite } = pkg.dependencies;
const { prisma } = pkg.devDependencies;
if (!prisma || !sqlite || !dotenv) throw new Error("Missing migration dependency");
pkg.dependencies = { prisma, dotenv, "better-sqlite3": sqlite };
delete pkg.devDependencies;
delete pkg.scripts;
fs.writeFileSync("package.json", JSON.stringify(pkg));
JS
npm prune --offline --no-save --ignore-scripts --no-fund --no-audit
SH

FROM base AS migration
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=migration-deps /app/package.json /app/package.json
COPY --from=migration-deps /app/node_modules /app/node_modules
COPY prisma.config.ts ./
COPY prisma/*.prisma ./prisma/
COPY prisma/migrations/ ./prisma/migrations/
USER node
CMD ["./node_modules/.bin/prisma", "migrate", "deploy"]

FROM base AS runner
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public
USER node
EXPOSE 3000
CMD ["node", "server.js"]
