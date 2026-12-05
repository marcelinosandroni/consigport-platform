# syntax=docker/dockerfile:1

# ── Runtime ─────────────────────────────────────────────────────────────────
# O ConsigPort front é um app Vite RSC (React Server Components): o HTML é
# gerado sob demanda pelo servidor (rsc-html-stream), NÃO é arquivo estático.
# Por isso o runtime é Node rodando `vite preview`, não nginx servindo dist.
FROM node:24-alpine AS runtime

RUN corepack enable && corepack prepare pnpm@12.15.0 --activate
WORKDIR /app

# Dependências primeiro (camada cacheável).
COPY central-convenios-mock-web/package.json central-convenios-mock-web/pnpm-lock.yaml central-convenios-mock-web/.npmrc ./
RUN pnpm install

# Bundle já construído no host (pnpm run build) + config do Vite.
COPY central-convenios-mock-web/dist ./dist
COPY central-convenios-mock-web/vite.config.ts ./

ENV NODE_ENV=production
EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=5 \
  CMD wget -qO- http://127.0.0.1:80/ || exit 1

# Sobe o servidor RSC na porta 80 (mapeada para 5173 pelo compose).
CMD ["pnpm", "exec", "vite", "preview", "--port", "80", "--host", "0.0.0.0"]