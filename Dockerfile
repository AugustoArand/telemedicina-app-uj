# ---- Build ----
FROM node:22-bookworm-slim AS build
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ && rm -rf /var/lib/apt/lists/*
WORKDIR /app

COPY frontend/package*.json frontend/
RUN cd frontend && npm ci --no-audit --no-fund
COPY backend/package*.json backend/
RUN cd backend && npm ci --no-audit --no-fund

COPY frontend frontend
RUN cd frontend && npm run build
COPY backend backend
RUN cd backend && npm run build && npm prune --omit=dev

# ---- Runtime ----
FROM node:22-bookworm-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/backend/node_modules backend/node_modules
COPY --from=build /app/backend/dist backend/dist
COPY --from=build /app/backend/package.json backend/package.json
COPY --from=build /app/frontend/dist frontend/dist
RUN mkdir -p /data
WORKDIR /app/backend
EXPOSE 3000
CMD ["node", "dist/main"]
