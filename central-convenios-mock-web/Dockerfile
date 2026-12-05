# syntax=docker/dockerfile:1

# ── Runtime ─────────────────────────────────────────────────────────────────
FROM nginx:alpine AS runtime

# Serve the already-built frontend dist (produced by `pnpm run build` on the host).
COPY central-convenios-mock-web/dist /usr/share/nginx/html
COPY central-convenios-mock-web/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:80/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
