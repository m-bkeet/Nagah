# syntax=docker/dockerfile:1
FROM node:22-bookworm-slim AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY index.html vite.config.ts tsconfig.json tsconfig.node.json firebase-applet-config.json server.ts ./
COPY public ./public
COPY src ./src
COPY server ./server

RUN npm run build && npm prune --omit=dev

FROM node:22-bookworm-slim AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8080

COPY --from=builder /app/package.json /app/firebase-applet-config.json /app/server.cjs ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/public ./public
COPY --from=builder /app/server/assets ./server/assets

RUN mkdir -p /app/data/backups /app/data/media && chown -R node:node /app/data

USER node
EXPOSE 8080

CMD ["node", "server.cjs"]
