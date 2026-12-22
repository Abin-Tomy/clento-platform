# One image for the API and the worker (docs/decisions/0003, rule 7). Build from the repository
# root, because the API uses the workspaces' lockfile and packages/shared:
#
#   docker build -f apps/api/Dockerfile -t clento-api .
#
#   API (default):  node dist/main.js     health check: GET /health
#   Worker:         node dist/worker.js   health check: node dist/worker-health.js
#   Seed:           node dist/seed.js     one-off
#
# Migrations need the Prisma CLI, which the running services do not, so they have their own
# target. Build it from the same commit and run it before the new version starts:
#
#   docker build -f apps/api/Dockerfile --target migrate -t clento-api-migrate .
#
# No settings or secrets are in the image; they come from the environment
# (apps/api/.env.example lists them). Keep the Node version the same as .nvmrc.

FROM node:24.23.0-bookworm-slim AS base
WORKDIR /repo
# npm checks the lockfile against every workspace, so it needs all their package.json files.
COPY package.json package-lock.json .npmrc ./
COPY apps/api/package.json apps/api/
COPY apps/dashboard/package.json apps/dashboard/
COPY packages/shared/package.json packages/shared/
COPY packages/api-client/package.json packages/api-client/

FROM base AS build
# Prisma's engine needs OpenSSL.
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
RUN npm ci -w api -w @clento/shared
COPY tsconfig.base.json ./
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN npm run build -w @clento/shared && npm run build -w api

# Applies the committed migrations (DATABASE_URL), then exits.
FROM build AS migrate
WORKDIR /repo/apps/api
USER node
CMD ["node", "../../node_modules/prisma/build/index.js", "migrate", "deploy"]

# npm counts the Prisma CLI as an optional package of @prisma/client, so leaving out only dev
# packages would keep it (over 300 MB). Leaving out optional ones too drops it, and also the
# compiled part of @node-rs/argon2, which is copied back from the build. A new package with a
# compiled optional part needs the same, unless it also works without it (BullMQ's msgpackr does).
FROM base AS production-packages
RUN npm ci --omit=dev --omit=optional -w api -w @clento/shared
COPY --from=build /repo/node_modules/@node-rs node_modules/@node-rs

FROM node:24.23.0-bookworm-slim AS runtime
ENV NODE_ENV=production
WORKDIR /repo/apps/api
COPY --from=production-packages /repo/node_modules /repo/node_modules
COPY --from=build /repo/packages/shared/package.json /repo/packages/shared/
COPY --from=build /repo/packages/shared/dist /repo/packages/shared/dist
COPY --from=build /repo/apps/api/package.json ./
COPY --from=build /repo/apps/api/dist ./dist
USER node
EXPOSE 3001
CMD ["node", "--enable-source-maps", "dist/main.js"]
