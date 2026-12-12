FROM node:24-slim AS base
WORKDIR /app
RUN mkdir -p /data /snapshot && chown node:node /data /snapshot

FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

FROM deps AS builder
COPY . .
ENV DATABASE_URL=file:/tmp/velsa-build.sqlite
ENV NEXT_TELEMETRY_DISABLED=1
RUN npx prisma generate
ARG NEXT_PUBLIC_SITE_URL
RUN npm run build

FROM deps AS migration
COPY . .
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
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
