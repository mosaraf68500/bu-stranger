# syntax=docker/dockerfile:1
FROM node:24-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM deps AS build
# Public values are inlined into the browser bundle at build time.
ARG NEXT_PUBLIC_API_URL=http://localhost:5050
ARG NEXT_PUBLIC_SITE_URL=http://localhost:3030
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL NEXT_TELEMETRY_DISABLED=1
COPY . .
RUN npm run build

FROM node:24-bookworm-slim AS runtime
ENV NODE_ENV=production PORT=3030 HOSTNAME=0.0.0.0 NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
# Fonts for the server-rendered share cards (Bangla + emoji).
COPY --from=build --chown=node:node /app/assets ./assets
USER node
EXPOSE 3030
CMD ["node", "server.js"]
