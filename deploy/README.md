# Deployment

Platform deployment configs. The standard self-hosted setup is `docker-compose.prod.yml` at the repo root.

## Render

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/saadfikri/OpenQualityHub)

After the blueprint deploys, set `DATABASE_URL` to `jdbc:postgresql://<host>:5432/openqualityhub` using the internal host shown under your Render database's connection info.

## Railway

Create a project, add a **PostgreSQL** plugin, connect this repo. Set:
```
JWT_SECRET=$(openssl rand -base64 48)
SPRING_PROFILES_ACTIVE=production
```

## Fly.io

```bash
fly apps create <app-name>
fly postgres create --name <app-name>-db && fly postgres attach <app-name>-db
fly secrets set JWT_SECRET=$(openssl rand -base64 48) SPRING_PROFILES_ACTIVE=production
fly deploy --config deploy/fly.toml
```

Change `app` and `primary_region` in `fly.toml` before deploying.

## Coolify

New service → Docker Compose → paste `deploy/coolify.yml`.

## CapRover

One-click app catalog → search **Open Quality Hub**.

## Portainer

App templates catalog → **Open Quality Hub** stack.
