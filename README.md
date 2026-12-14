<div align="center">

<img src="frontend/public/logo.svg" alt="Open Quality Hub" width="280" />

### Quality Gate & Test Reporting Platform

Aggregate CI test results, detect flaky tests, and block releases before they ship.

[![Release](https://img.shields.io/github/v/release/saadfikri/OpenQualityHub?color=blue)](https://github.com/saadfikri/OpenQualityHub/releases)
[![CI](https://github.com/saadfikri/OpenQualityHub/actions/workflows/ci.yml/badge.svg)](https://github.com/saadfikri/OpenQualityHub/actions/workflows/ci.yml)
[![Tests](https://img.shields.io/badge/tests-664%20passed-success.svg)](https://github.com/saadfikri/OpenQualityHub)
[![E2E](https://img.shields.io/badge/E2E-52%20Playwright-blueviolet.svg)](https://github.com/saadfikri/OpenQualityHub)
[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL%20v3-blue.svg)](LICENSE)
[![Java 21](https://img.shields.io/badge/Java-21-orange.svg)](https://openjdk.org/projects/jdk/21/)
[![Spring Boot 3.2](https://img.shields.io/badge/Spring%20Boot-3.2-brightgreen.svg)](https://spring.io/projects/spring-boot)
[![React 19](https://img.shields.io/badge/React-19-61DAFB.svg)](https://react.dev/)
[![PostgreSQL 17](https://img.shields.io/badge/PostgreSQL-17-336791.svg)](https://www.postgresql.org/)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

[Live Demo](https://demo.openqualityhub.org) · [Getting Started](#getting-started) · [Docker](#docker-recommended) · [API Docs](#api-reference) · [Roadmap](ROADMAP.md) · [Contributing](CONTRIBUTING.md)

</div>

---

## Why Open Quality Hub?

Your CI runs tests. You get a green checkbox. You deploy.

That checkbox doesn't tell you whether pass rate is trending down over three sprints, which tests flip between pass and fail every other run, why the same assertion keeps failing in staging, or whether this specific build is safe to ship.

Open Quality Hub sits between CI and release:

- **Quality gate** — block a release when pass rate falls below your configured threshold, before it reaches production
- **Flaky test detection** — stable fingerprinting separates genuinely broken tests from noise; trend charts show whether a test is getting worse
- **AI failure analysis** — Claude categorizes failures into 9 root-cause buckets with confidence scoring, without reading logs manually
- **Release readiness scoring** — 40/30/30 weighted score (pass rate, defect impact, automation coverage) with multi-role sign-off chain
- **Maestro mobile testing** — the only platform with a native dashboard for Maestro flows; used by teams at Meta, Amazon, Stripe
- **Cross-team QA governance** — service catalog, 8-state request lifecycle, SLA monitoring, capacity planning

<div align="center">
<img src="docs/screenshots/dashboard.png" alt="Quality Gate Dashboard" width="800" />
<p><em>Quality gate dashboard — pass rate trends, flaky test detection, release readiness across all projects</em></p>
</div>

## Capabilities

| Area | What it does |
|------|-------------|
| **Quality Dashboard** | Pass rate trends, defect density, automation coverage, quality scorecards, streaming CSV export |
| **Test Intelligence** | Flaky test detection, stable fingerprinting, AI failure analysis (9 categories, confidence scoring) |
| **Release Confidence** | 40/30/30 weighted readiness scoring, severity-aware defect impact, policy-based quality gates, sign-off chain (QA Lead → EM → PO) |
| **Maestro Mobile Testing** | Device compatibility matrix, flow analytics, top failing flows, platform summary, dual-format JSON parser (CLI + Cloud), webhook integration |
| **Cross-Team QA** | Service catalog, 8-state request lifecycle, SLA breach alerts, capacity planning |
| **CI/CD Integrations** | Webhook ingestion with HMAC validation, GitHub/GitLab/Jenkins/Jira connectors, Maestro Cloud webhooks |
| **Documentation** | Asset health scoring, review workflows, staleness detection |
| **Test Data** | Synthetic generation with Datafaker — random, boundary, edge case, localization strategies |
| **Security** | JWT auth (access + refresh tokens), 5 system roles, 44 permissions, rate limiting, audit trail, SSE notifications |

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        React 19 + TypeScript                     │
│               Tailwind CSS · React Query · Recharts              │
├─────────────────────────────────────────────────────────────────┤
│                     REST API (25 Controllers)                    │
│            JWT Auth · RBAC · Rate Limiting · CORS                │
├──────────┬──────────┬──────────┬──────────┬─────────────────────┤
│  Test    │ Release  │  QA      │ Maestro  │   AI Analysis       │
│ Intel    │ Confid.  │ Request  │ Mobile   │   (Claude API)      │
│ Engine   │ Engine   │ Engine   │ Engine   │                     │
├──────────┴──────────┴──────────┴──────────┴─────────────────────┤
│            Spring Boot 3.2 · MapStruct · Caffeine Cache          │
│         Flyway · JPA/Hibernate · Streaming Exports               │
├─────────────────────────────────────────────────────────────────┤
│        PostgreSQL 17 · JSONB · Partial Indexes · GIN FTS         │
└─────────────────────────────────────────────────────────────────┘
```

**Key numbers:** 51 entities · 47 repositories · 27 controllers · 8 Flyway migrations · 10 performance indexes

## Tech Stack

| Layer | Technologies |
|-------|-------------|
| **Frontend** | React 19 · TypeScript · Tailwind CSS v4 · Vite 8 · React Query · Recharts · Axios |
| **Backend** | Java 21 · Spring Boot 3.2 · MapStruct 1.5 · Lombok · JJWT 0.12 · Caffeine Cache |
| **Database** | PostgreSQL 17 · JSONB columns · Full-text search (GIN) · Partial indexes · Flyway migrations |
| **AI** | Anthropic Claude API · Async analysis pipeline · Graceful degradation · Human feedback loop |
| **Testing** | JUnit 5 · Mockito (664 unit tests) · Playwright (52 E2E tests) · JaCoCo coverage |
| **DevOps** | Docker (all-in-one image) · GitHub Actions (CI/CD) · Multi-arch builds (amd64/arm64) · GHCR + Docker Hub |

## Getting Started

### Prerequisites

- Java 21+
- Node.js 18+
- PostgreSQL 17+

### Docker (recommended)

```bash
# Single all-in-one image — just add PostgreSQL
docker run -d --name openqualityhub -p 9000:9000 \
  -e DATABASE_URL=jdbc:postgresql://host.docker.internal:5432/openqualityhub \
  -e DATABASE_USERNAME=postgres \
  -e DATABASE_PASSWORD=secret \
  -e JWT_SECRET=$(openssl rand -base64 48) \
  openqualityhub/openqualityhub
```

Or with Docker Compose (includes PostgreSQL):

```bash
git clone https://github.com/saadfikri/OpenQualityHub.git
cd OpenQualityHub
cp .env.example .env
# Edit .env — set JWT_SECRET (required): openssl rand -base64 48
docker compose -f docker-compose.prod.yml up -d
```

Open **http://localhost:9000** — Swagger at **http://localhost:9000/swagger-ui/**

### Manual Setup

```bash
# 1. Create the database
createdb openqualityhub

# 2. Start the backend (auto-runs Flyway migrations)
cd backend
mvn spring-boot:run

# 3. Start the frontend
cd frontend
npm install && npm run dev
```

The app runs at **http://localhost:5173** — API at **http://localhost:8080**.

### Demo Account

Try it instantly at **[demo.openqualityhub.org](https://demo.openqualityhub.org)** or locally:

| Email | Password | Role |
|-------|----------|------|
| `sarah.chen@demo.oqh` | `Demo123!` | Admin (full access) |
| `marcus.johnson@demo.oqh` | `Demo123!` | QA Manager |
| `elena.rodriguez@demo.oqh` | `Demo123!` | QA Engineer |
| `priya.patel@demo.oqh` | `Demo123!` | Developer |

### Import Your First Test Results

```bash
# Import JUnit XML results
curl -X POST http://localhost:8080/api/v1/test-runs/import/junit \
  -H "Authorization: Bearer <token>" \
  -F "projectId=<project-uuid>" \
  -F "name=Nightly Suite" \
  -F "file=@test-results.xml"

# Import Maestro mobile test results
curl -X POST http://localhost:8080/api/v1/maestro/import \
  -H "Authorization: Bearer <token>" \
  -F "projectId=<project-uuid>" \
  -F "name=Mobile Regression" \
  -F "file=@maestro-results.json"
```

## API Reference

Full Swagger UI available at **http://localhost:8080/swagger-ui.html** after starting the backend.

**Key endpoints:**

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/v1/auth/login` | Authenticate and get JWT tokens |
| `POST` | `/api/v1/test-runs/import/{format}` | Import test results (junit, playwright, cypress, testng, webdriverio, maestro) |
| `GET` | `/api/v1/dashboard` | Quality metrics dashboard |
| `POST` | `/api/v1/releases/{id}/readiness` | Generate release readiness report |
| `GET` | `/api/v1/maestro/dashboard` | Maestro device matrix & flow analytics |
| `POST` | `/api/v1/webhooks/{provider}` | Receive CI/CD webhook events |

## Testing

```bash
# Backend unit tests (664 tests)
cd backend && mvn test

# E2E tests (52 Playwright tests)
cd frontend && npx playwright test

# Test with coverage report
cd backend && mvn test jacoco:report
# Report at: backend/target/site/jacoco/index.html
```

## Roadmap

See the full [ROADMAP.md](ROADMAP.md) for detailed plans.

**Current (v0.2.0):** Multi-framework test import, flaky test detection, AI failure analysis, release quality gates, Maestro mobile testing, QA service catalog, capacity planning.

**Next (v0.3.0):** Test analytics timeline, email/Slack/Teams notifications, scheduled PDF reports, custom dashboard widgets.

**Planned (v0.4.0):** LDAP/SAML/OIDC SSO, Jira bidirectional sync, public API with API keys, GraphQL API.

## Contributing

We welcome contributions — see our [Contributing Guide](CONTRIBUTING.md) for setup instructions, code style, and PR process.

## Security

If you discover a security vulnerability, please report it responsibly by emailing **contact@openqualityhub.org** instead of opening a public issue.

## License

[GNU Affero General Public License v3.0](LICENSE)

---

<div align="center">

**Built for the people behind software quality.**

[Report a Bug](https://github.com/saadfikri/OpenQualityHub/issues) · [Request a Feature](https://github.com/saadfikri/OpenQualityHub/issues) · [Star the Repo](https://github.com/saadfikri/OpenQualityHub)

</div>
