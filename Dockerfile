FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm test && npm run evaluate && npm run build && npm prune --omit=dev
FROM node:24-bookworm-slim
WORKDIR /app
ENV CONTAINER_MODE=1
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./
COPY src/core ./src/core
COPY src/application ./src/application
COPY server ./server
USER node
EXPOSE 4173
HEALTHCHECK --interval=30s --timeout=5s CMD node -e "fetch('http://127.0.0.1:4173/api/health').then(r=>process.exit(r.ok?0:1))"
CMD ["node","server/main.ts"]
