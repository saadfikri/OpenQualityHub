# Open Quality Hub — Deployment Templates

One-click and platform-specific deployment configurations.

## Render.com

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/saadfikri/OpenQualityHub)

The `render.yaml` at the repo root defines:
- Web service using `openqualityhub/openqualityhub:latest`
- PostgreSQL 17 database (free plan)
- Auto-generated JWT secret

## Railway

1. Create a project at [railway.app](https://railway.app)
2. Add a **PostgreSQL** plugin
3. Connect this GitHub repo — Railway auto-detects `deploy/railway.toml`
4. Set `JWT_SECRET` via `openssl rand -base64 48`
5. Set `SPRING_PROFILES_ACTIVE=production`

## Fly.io

```bash
fly auth login
fly apps create openqualityhub
fly postgres create --name openqualityhub-db
fly postgres attach openqualityhub-db
fly secrets set JWT_SECRET=$(openssl rand -base64 48)
fly secrets set SPRING_PROFILES_ACTIVE=production
fly deploy --config deploy/fly.toml
```

## Coolify

Paste `deploy/coolify.yml` as a new **Docker Compose** service in your Coolify instance.

## CapRover

Available in the **CapRover one-click apps** catalog: search "Open Quality Hub".

## Portainer

Available in the **Portainer Templates** catalog (stack template).

## Standard Docker

```bash
docker run -d -p 9000:9000 \
  -e DATABASE_URL=jdbc:postgresql://host:5432/openqualityhub \
  -e DATABASE_USERNAME=postgres \
  -e DATABASE_PASSWORD=secret \
  -e JWT_SECRET=$(openssl rand -base64 48) \
  openqualityhub/openqualityhub:latest
```

Or with Docker Compose (includes PostgreSQL):

```bash
cp .env.example .env   # edit JWT_SECRET and passwords
docker compose -f docker-compose.prod.yml up -d
```
