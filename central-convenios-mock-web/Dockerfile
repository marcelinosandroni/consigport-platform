# syntax=docker/dockerfile:1

# ── Runtime ─────────────────────────────────────────────────────────────────
FROM nginx:alpine AS runtime

# Serve the already-built frontend dist (produced by `pnpm run build` on the host).
COPY frontend/dist /usr/share/nginx/html

EXPOSE 5173

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:5173/ || exit 1

# Listen on port 5173 to match the compose port mapping.
RUN sed -i 's/listen 80/listen 5173/' /etc/nginx/conf.d/default.conf

CMD ["nginx", "-g", "daemon off;"]
