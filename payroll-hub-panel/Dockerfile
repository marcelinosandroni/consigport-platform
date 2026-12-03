# syntax=docker/dockerfile:1

# ── Build ──────────────────────────────────────────────────────
# Payroll Hub panel: Vite + React 19 SPA, dark Matrix theme.
FROM node:24-alpine AS build
WORKDIR /workspace

RUN npm install --global npm@12.0.2

COPY payroll-hub-panel/package.json payroll-hub-panel/package-lock.json payroll-hub-panel/
RUN npm ci --prefix payroll-hub-panel

COPY payroll-hub-panel payroll-hub-panel
RUN npm run --prefix payroll-hub-panel build

# ── Runtime ────────────────────────────────────────────────────
# nginx serve os arquivos estáticos e faz reverse-proxy same-origin
# para os caminhos do painel e de administração do mock da Central.
FROM nginx:alpine AS runtime
COPY --from=build /workspace/payroll-hub-panel/dist /usr/share/nginx/html
COPY payroll-hub-panel/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 5174

CMD ["nginx", "-g", "daemon off;"]
