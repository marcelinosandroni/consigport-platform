# syntax=docker/dockerfile:1

# ── Runtime ─────────────────────────────────────────────────────────────────
FROM nginx:alpine AS runtime

# Serve the already-built Payroll Hub dist (produced by `pnpm run build` on the host).
COPY dist /usr/share/nginx/html

# The official image runs envsubst on /etc/nginx/templates/*.template at boot,
# so the panel and the mock API share the same origin (no CORS).
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
ENV MOCK_UPSTREAM=http://central-convenios-mock-api:8081

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:80/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
