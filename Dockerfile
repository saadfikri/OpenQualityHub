# =============================================================
# Open Quality Hub - All-in-One Docker Image
# =============================================================
# Multi-stage build: Frontend → Backend → Runtime (nginx + JRE)
#
# Usage:
#   docker run -d -p 9000:9000 \
#     -e DATABASE_URL=jdbc:postgresql://host:5432/openqualityhub \
#     -e DATABASE_USERNAME=postgres \
#     -e DATABASE_PASSWORD=secret \
#     -e JWT_SECRET=$(openssl rand -base64 48) \
#     openqualityhub/openqualityhub
#
# =============================================================

# ---- Stage 1: Build Frontend ----
FROM node:20-alpine AS frontend-build
WORKDIR /app/frontend

RUN apk upgrade --no-cache

COPY frontend/package.json frontend/package-lock.json* ./
RUN npm ci --no-audit --no-fund

COPY frontend/ .
RUN npm run build

# ---- Stage 2: Build Backend ----
FROM maven:3.9-eclipse-temurin-21-alpine AS backend-build
WORKDIR /app/backend

RUN apk upgrade --no-cache

COPY backend/pom.xml .
RUN mvn dependency:go-offline -B

COPY backend/src ./src

# Embed frontend build output into Spring Boot static resources
COPY --from=frontend-build /app/frontend/dist ./src/main/resources/static/

RUN mvn package -DskipTests -B

# ---- Stage 3: Runtime ----
FROM eclipse-temurin:21-jre-alpine

# Upgrade Alpine packages first (fixes known CVEs in musl, openssl, libcrypto, etc.)
# then install nginx
RUN apk upgrade --no-cache && \
    apk add --no-cache nginx && \
    mkdir -p /run/nginx && \
    addgroup -S oqh && adduser -S oqh -G oqh && \
    chown -R oqh:oqh /run/nginx /var/lib/nginx /var/log/nginx

WORKDIR /app

# Copy backend JAR
COPY --from=backend-build /app/backend/target/*.jar app.jar

# Copy frontend static files for nginx
COPY --from=frontend-build /app/frontend/dist /usr/share/nginx/html

# Copy nginx config
COPY docker/nginx.conf /etc/nginx/http.d/default.conf

# Copy entrypoint
COPY docker/entrypoint.sh /app/entrypoint.sh
RUN chmod +x /app/entrypoint.sh && chown -R oqh:oqh /app

USER oqh

EXPOSE 9000

HEALTHCHECK --interval=30s --timeout=5s --retries=3 --start-period=45s \
  CMD wget -qO- http://localhost:9000/ || exit 1

ENTRYPOINT ["/app/entrypoint.sh"]
