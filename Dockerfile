ARG NODE_VERSION=24.21.0

FROM node:${NODE_VERSION}-slim AS build

WORKDIR /app

# Copy manifests (and local Data Connect SDK while still in package.json) first for layer caching
COPY package*.json ./
COPY dataconnect/src ./dataconnect/src

RUN npm ci

COPY . .

RUN npm run build && npm prune --omit=dev

FROM node:${NODE_VERSION}-slim AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

COPY --from=build --chown=node:node /app/package*.json ./
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dataconnect/src ./dataconnect/src
COPY --from=build --chown=node:node /app/dist ./dist

USER node

EXPOSE 3000

# `nest build` currently emits dist/src/main.js because functions/ is outside src/.
# Once functions/ is removed, this can become dist/main.
CMD ["node", "dist/src/main"]
