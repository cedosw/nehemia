# Build-Kontext ist die Wurzel des Monorepos: docker build -f apps/keycloak/Dockerfile .
FROM node:24.24.0-bookworm-slim AS node

# Keycloakify packt das Theme mit Maven, deshalb Java als Basis und Node dazu.
FROM maven:3.10.2-eclipse-temurin-27 AS build
COPY --from=node /usr/local/bin/node /usr/local/bin/
COPY --from=node /usr/local/lib/node_modules /usr/local/lib/node_modules
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
WORKDIR /repo
# Keycloakify ruft npm und npx auf.
RUN ln -s ../lib/node_modules/corepack/dist/corepack.js /usr/local/bin/corepack && corepack enable \
    && ln -s ../lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm \
    && ln -s ../lib/node_modules/npm/bin/npx-cli.js /usr/local/bin/npx
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY patches patches
COPY apps/keycloak/package.json apps/keycloak/
COPY packages/design-tokens/package.json packages/design-tokens/
COPY packages/eslint-config/package.json packages/eslint-config/
COPY packages/typescript-config/package.json packages/typescript-config/
COPY packages/ui/package.json packages/ui/
RUN pnpm install --frozen-lockfile --filter nehemia --filter keycloak...
COPY packages packages
COPY apps/keycloak apps/keycloak
COPY apps/web/src/app/favicon.ico apps/web/src/app/
# Ohne "pnpm run": Es installierte vorher den ganzen Workspace nach.
WORKDIR /repo/apps/keycloak
RUN node_modules/.bin/vite build && node_modules/.bin/keycloakify build

# Dieselbe Version nennt der Tag des Images in betrieb/compose.yml, betrieb/tests/deployment-test.sh prüft das.
FROM quay.io/keycloak/keycloak:26.8.4-2
COPY --from=build /repo/apps/keycloak/dist_keycloak/nehemia.jar /opt/keycloak/providers/
