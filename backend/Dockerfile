# syntax=docker/dockerfile:1

# ── Runtime ─────────────────────────────────────────────────────────────────
FROM eclipse-temurin:21-jre-alpine AS runtime

# The application never needs root: it only reads its own jar.
RUN addgroup -S consigport && adduser -S -G consigport consigport
WORKDIR /app
COPY backend/target/consigport-backend-0.1.0-SNAPSHOT.jar /app/app.jar

USER consigport
EXPOSE 8080

ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75.0"

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD wget -qO- http://localhost:8080/actuator/health || exit 1

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
