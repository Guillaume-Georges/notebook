# syntax=docker/dockerfile:1
# Build context is the REPO ROOT (see docker-compose.yml): the bundle needs the
# workspace packages. Two stages: install+bundle, then a tiny node-only runtime.

# --- build: install the workspace and bundle the API to one self-contained file ---
FROM node:22-slim AS build
RUN corepack enable
WORKDIR /repo
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm --filter @liaison/api build

# --- runtime: just node + dist/server.cjs (no node_modules) ---
FROM node:22-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /repo/apps/api/dist/server.cjs ./server.cjs
EXPOSE 3000
USER node
CMD ["node", "server.cjs"]
