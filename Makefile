.PHONY: dev dev-backend dev-frontend test test-backend test-e2e build docker-build docker-up docker-up-prod docker-down clean help

# ============================================================
# Open Quality Hub - Developer Commands
# ============================================================

help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

# --- Development ---

dev: ## Start backend + frontend for local development
	@echo "Starting backend..."
	@cd backend && JWT_SECRET=$$(openssl rand -base64 48) mvn spring-boot:run -DskipTests &
	@echo "Starting frontend..."
	@cd frontend && npm run dev

dev-backend: ## Start backend only
	cd backend && JWT_SECRET=$$(openssl rand -base64 48) mvn spring-boot:run -DskipTests

dev-frontend: ## Start frontend only (requires backend on :8080)
	cd frontend && npm run dev

dev-demo: ## Start backend with demo data
	cd backend && SPRING_PROFILES_ACTIVE=demo JWT_SECRET=$$(openssl rand -base64 48) mvn spring-boot:run -DskipTests

# --- Testing ---

test: test-backend test-e2e ## Run all tests

test-backend: ## Run backend unit tests (563 tests)
	cd backend && mvn verify -B -Dspring.profiles.active=test -DJWT_SECRET=dGVzdC1rZXktZm9yLWxvY2FsLXRlc3RpbmctMTIzNDU2Nzg5MA==

test-e2e: ## Run Playwright E2E tests (52 tests)
	cd frontend && npx playwright test

test-coverage: ## Run tests with JaCoCo coverage report
	cd backend && mvn verify jacoco:report -B -Dspring.profiles.active=test -DJWT_SECRET=dGVzdC1rZXktZm9yLWxvY2FsLXRlc3RpbmctMTIzNDU2Nzg5MA==
	@echo "Coverage report: backend/target/site/jacoco/index.html"

# --- Build ---

build: ## Build both backend and frontend
	cd backend && mvn package -DskipTests -B
	cd frontend && npm ci && npm run build

# --- Docker ---

docker-build: ## Build all-in-one Docker image locally
	docker build -t openqualityhub/openqualityhub:local .

docker-up: ## Start all services with Docker Compose (dev)
	docker compose up -d
	@echo ""
	@echo "Frontend:  http://localhost:3000"
	@echo "API:       http://localhost:8080"
	@echo "Swagger:   http://localhost:8080/swagger-ui.html"
	@echo "Login:     sarah.chen@demo.oqh / Demo123!"

docker-up-prod: ## Start production stack (pre-built images)
	docker compose -f docker-compose.prod.yml up -d
	@echo ""
	@echo "Open Quality Hub: http://localhost:9000"
	@echo "Login: sarah.chen@demo.oqh / Demo123!"

docker-down: ## Stop all Docker services
	docker compose down

docker-logs: ## Follow Docker logs
	docker compose logs -f

docker-reset: ## Stop services and remove volumes (fresh start)
	docker compose down -v

# --- Utilities ---

clean: ## Clean build artifacts
	cd backend && mvn clean
	cd frontend && rm -rf dist node_modules/.cache

db-create: ## Create the PostgreSQL database
	createdb openqualityhub

db-drop: ## Drop and recreate the database
	dropdb --if-exists openqualityhub
	createdb openqualityhub

lint-frontend: ## Run TypeScript type check
	cd frontend && npx tsc --noEmit

format-check: ## Check code formatting
	cd frontend && npx tsc --noEmit
