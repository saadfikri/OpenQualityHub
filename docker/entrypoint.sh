#!/bin/sh
set -e

echo "Starting Open Quality Hub..."

# Start nginx in background (port 9000 > 1024, no root needed)
nginx

# Start Spring Boot backend in foreground
exec java \
  -Djava.security.egd=file:/dev/./urandom \
  -XX:+UseContainerSupport \
  -XX:MaxRAMPercentage=75.0 \
  -jar /app/app.jar
