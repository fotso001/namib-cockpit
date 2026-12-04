# Image de production pour esiea.cloud : front compilé + serveur Node (API + Socket.IO).
# Images de base via le miroir Google de Docker Hub : les runners de l'école ne peuvent pas tirer depuis Docker Hub.

FROM mirror.gcr.io/library/node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
# --ignore-scripts : évite le téléchargement de cloudflared, inutile ici
RUN npm ci --ignore-scripts
COPY . .
RUN npm run build && npm prune --omit=dev --ignore-scripts

FROM mirror.gcr.io/library/node:24-slim
WORKDIR /app
ENV NODE_ENV=production \
    PORT=8080
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/server ./server
COPY --from=build /app/shared ./shared
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s \
  CMD node -e "fetch('http://127.0.0.1:8080/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"
CMD ["node", "--import", "tsx", "server/index.ts"]
