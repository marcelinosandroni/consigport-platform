# syntax=docker/dockerfile:1

# ── Compat: caminho legado do serviço Render `consigport-central-mock` ──────
# O blueprint (`render.yaml`) aponta o serviço para
# `./central-convenios-mock-api/Dockerfile`, mas o caminho configurado no
# dashboard ainda é `./central-convenios-mock/Dockerfile` (o sync do blueprint é
# manual). Este arquivo mantém o build do Render funcionando até o sync —
# constrói o módulo renomeado `central-convenios-mock-api` a partir do git.
FROM maven:3.10-eclipse-temurin-21 AS build
WORKDIR /workspace

COPY pom.xml ./
COPY backend/pom.xml backend/pom.xml
COPY central-convenios-mock-api/pom.xml central-convenios-mock-api/pom.xml
RUN mvn -B -q -pl central-convenios-mock-api -am -DskipTests dependency:go-offline

COPY central-convenios-mock-api/src central-convenios-mock-api/src
RUN mvn -B -q -pl central-convenios-mock-api -am -DskipTests package

# ── Runtime ─────────────────────────────────────────────────────────────────
FROM eclipse-temurin:21-jre-alpine AS runtime

# The mock never touches the filesystem: it answers from memory.
RUN addgroup -S consigport && adduser -S -G consigport consigport
WORKDIR /app
COPY --from=build \
  /workspace/central-convenios-mock-api/target/central-convenios-mock-api-*.jar \
  /app/app.jar

USER consigport
EXPOSE 8081

ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75.0"

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD wget -qO- http://localhost:8081/actuator/health || exit 1

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
