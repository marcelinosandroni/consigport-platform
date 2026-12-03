# syntax=docker/dockerfile:1

# ── Build ───────────────────────────────────────────────────────────────────
FROM node:24 AS build
WORKDIR /app
COPY payroll-hub-panel/package.json payroll-hub-panel/package-lock.json /app/
RUN npm ci
COPY payroll-hub-panel /app/
RUN npm run build

# ── Runtime ─────────────────────────────────────────────────────────────────
FROM nginx:alpine AS runtime

# SPA estática: o nginx serve o build do Vite e faz reverse-proxy de
# `/_panel/*`, `/_admin/*` e `/autorizacoes` para o mock (mesma origem,
# sem CORS). O upstream vem de MOCK_UPSTREAM e é substituído no
# ponto de montagem de templates do próprio nginx.
ENV MOCK_UPSTREAM=http://localhost:8081

COPY --from=build /app/dist /usr/share/nginx/html
COPY payroll-hub-panel/nginx/default.conf.template /etc/nginx/templates/default.conf.template

EXPOSE 80
