#!/usr/bin/env bash
# ==============================================================================
# Mao (猫) - Local Development Environment Starter
# Sets up environment, ensures database is ready, and starts dev servers
# ==============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

cd "${ROOT_DIR}"

# Color codes for terminal output
RED='\033[0;32m' # Green for success, Red for error
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m' # No Color

log_info() { echo -e "${CYAN}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[SUCCESS]${NC} $1"; }
log_warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }
log_error() { echo -e "\033[0;31m[ERROR]${NC} $1"; }

show_help() {
  cat << EOF
Mao (猫) Development Server Helper

Usage:
  bash scripts/dev.sh [OPTIONS]

Options:
  --with-db       Ensure PostgreSQL is running in Docker before starting dev servers (default)
  --no-db         Skip starting PostgreSQL in Docker (assumes external DB)
  --db-only       Start PostgreSQL container in background and exit
  --migrate       Run database migrations and exit
  --seed          Run database seed script and exit
  --docker        Start the full dev environment using docker-compose.dev.yml
  --help, -h      Show this help message

Examples:
  ./scripts/dev.sh              # Standard local development startup
  ./scripts/dev.sh --db-only    # Spin up Postgres for testing
  ./scripts/dev.sh --docker     # Run everything in Docker containers
EOF
}

START_DB=true
DB_ONLY=false
RUN_MIGRATE=false
RUN_SEED=false
USE_DOCKER=false

while [[ $# -gt 0 ]]; do
  case $1 in
    --with-db)
      START_DB=true
      shift
      ;;
    --no-db)
      START_DB=false
      shift
      ;;
    --db-only)
      DB_ONLY=true
      START_DB=true
      shift
      ;;
    --migrate)
      RUN_MIGRATE=true
      shift
      ;;
    --seed)
      RUN_SEED=true
      shift
      ;;
    --docker)
      USE_DOCKER=true
      shift
      ;;
    --help|-h)
      show_help
      exit 0
      ;;
    *)
      log_error "Unknown option: $1"
      show_help
      exit 1
      ;;
  esac
done

# ------------------------------------------------------------------------------
# 1. Environment and Prerequisites Validation
# ------------------------------------------------------------------------------
log_info "Verifying development prerequisites..."

if ! command -v bun >/dev/null 2>&1; then
  log_error "Bun is not installed! Please install Bun: https://bun.sh"
  exit 1
fi
log_info "Using Bun $(bun --version)"

# Check .env file
if [ ! -f ".env" ]; then
  log_warn ".env file not found. Generating .env from .env.example with secure keys..."
  if [ -f ".env.example" ]; then
    bash "${SCRIPT_DIR}/generate-keys.sh" -w .env
    # Adjust DATABASE_URL for local dev if needed
    sed -i "s|DATABASE_URL=postgres://mao:.*@postgres:5432/mao|DATABASE_URL=postgres://mao:mao_dev_secret_change_in_production@localhost:5432/mao|" .env
    log_success "Created .env file with generated secrets."
  else
    log_error ".env.example is missing! Cannot initialize .env"
    exit 1
  fi
fi

# Ensure local audio cache directory exists
mkdir -p "${ROOT_DIR}/data/audio_cache"

# If docker mode is selected
if [ "$USE_DOCKER" = true ]; then
  log_info "Starting Mao full development stack in Docker Compose..."
  docker compose -f docker-compose.dev.yml up --build
  exit 0
fi

# ------------------------------------------------------------------------------
# 2. Database Service (Docker Compose Postgres)
# ------------------------------------------------------------------------------
if [ "$START_DB" = true ]; then
  if ! command -v docker >/dev/null 2>&1; then
    log_warn "Docker is not installed or running. Skipping automatic Postgres container start."
  else
    log_info "Checking PostgreSQL container status..."
    if ! docker compose ps --services --filter "status=running" | grep -q "postgres"; then
      log_info "Starting PostgreSQL container via docker compose..."
      docker compose up -d postgres
    else
      log_info "PostgreSQL container is already running."
    fi

    log_info "Waiting for PostgreSQL to be ready..."
    MAX_RETRIES=20
    COUNT=0
    until docker compose exec -T postgres pg_isready -U mao -d mao >/dev/null 2>&1 || [ $COUNT -ge $MAX_RETRIES ]; do
      sleep 1
      COUNT=$((COUNT + 1))
    done

    if [ $COUNT -ge $MAX_RETRIES ]; then
      log_error "PostgreSQL did not become healthy in time."
      exit 1
    fi
    log_success "PostgreSQL is healthy and accepting connections on port 5432."
  fi
fi

if [ "$DB_ONLY" = true ]; then
  log_success "PostgreSQL is running. Exiting as requested by --db-only."
  exit 0
fi

# ------------------------------------------------------------------------------
# 3. Monorepo Dependencies & Migrations
# ------------------------------------------------------------------------------
if [ ! -d "node_modules" ] || [ ! -d "packages/web/node_modules" ]; then
  log_info "Installing monorepo dependencies..."
  bun install
fi

# Run migrations if database is available
if [ -f "packages/api/src/db/migrate.ts" ]; then
  log_info "Running database migrations..."
  bun run db:migrate || log_warn "Database migration encountered an issue (check connection string in .env)"
fi

if [ "$RUN_MIGRATE" = true ]; then
  log_success "Database migrations executed."
  exit 0
fi

if [ "$RUN_SEED" = true ]; then
  if [ -f "packages/api/src/db/seed.ts" ]; then
    log_info "Seeding database..."
    bun run db:seed
    log_success "Database seeded successfully."
  else
    log_warn "Seed script packages/api/src/db/seed.ts not found."
  fi
  exit 0
fi

# ------------------------------------------------------------------------------
# 4. Start Development Servers
# ------------------------------------------------------------------------------
log_info "Starting Mao Development Servers..."
echo ""
echo -e "${BOLD}${GREEN}======================================================${NC}"
echo -e "${BOLD}${GREEN}  🐱 Mao (猫) - Mandarin Flashcards Dev Server        ${NC}"
echo -e "${BOLD}${GREEN}======================================================${NC}"
echo -e "  Backend API:  ${CYAN}http://localhost:3000${NC} (or http://localhost:4000)"
echo -e "  Frontend SPA: ${CYAN}http://localhost:5173${NC}"
echo -e "  Postgres DB:  ${CYAN}localhost:5432${NC}"
echo -e "${BOLD}${GREEN}======================================================${NC}"
echo ""

# Trap exit signals to cleanly kill child processes
cleanup() {
  echo ""
  log_info "Stopping development servers..."
  kill $(jobs -p) 2>/dev/null || true
  exit 0
}
trap cleanup SIGINT SIGTERM EXIT

# Start API and Web servers concurrently
bun --filter "@mao/api" dev &
API_PID=$!

bun --filter "@mao/web" dev &
WEB_PID=$!

wait $API_PID $WEB_PID
