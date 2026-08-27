#!/usr/bin/env bash
# ==============================================================================
# Mao (猫) - Production Deployment to Homelab LXC
# Target: 10.20.20.11 (LXC Container behind Cloudflare Tunnel)
# ==============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

cd "${ROOT_DIR}"

# ------------------------------------------------------------------------------
# Default Configuration
# ------------------------------------------------------------------------------
LXC_HOST="${LXC_HOST:-10.20.20.11}"
LXC_USER="${LXC_USER:-deployer}"
DEPLOY_DIR="${DEPLOY_DIR:-/home/deployer/mao}"
APP_PORT="${APP_PORT:-4000}"
BUILD_LOCAL=false
RUN_MIGRATIONS=true
RUN_SEED=true
DRY_RUN=false
SKIP_HEALTHCHECK=false

# ANSI Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
RED='\033[0;31m'
BOLD='\033[1m'
NC='\033[0m'

log_info() { echo -e "${CYAN}[DEPLOY:INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[DEPLOY:SUCCESS]${NC} $1"; }
log_warn() { echo -e "${YELLOW}[DEPLOY:WARN]${NC} $1"; }
log_error() { echo -e "${RED}[DEPLOY:ERROR]${NC} $1"; }

show_help() {
  cat << EOF
Mao (猫) Homelab LXC Deployment Script

Target Host: ${LXC_HOST} (Homelab LXC Container)

Usage:
  bash scripts/deploy.sh [OPTIONS]

Options:
  --host <IP/HOSTNAME>   Target LXC host (default: 10.20.20.11)
  --user <USERNAME>      SSH user on LXC (default: root)
  --dir <REMOTE_PATH>    Remote deployment directory (default: /opt/mao)
  --build-local          Build Docker image locally and stream to remote via SSH
  --no-migrate           Skip running database migrations post-deployment
  --seed                 Run database seed script on remote after migrations
  --skip-healthcheck     Skip waiting for container health check
  --dry-run              Display commands that would run without executing
  --help, -h             Show this help message

Environment Variables:
  LXC_HOST               Override default host (10.20.20.11)
  LXC_USER               Override default SSH user (root)
  DEPLOY_DIR             Override remote deploy directory (/opt/mao)
  APP_PORT               Override HTTP port (4000)

Examples:
  ./scripts/deploy.sh                       # Standard remote deploy & migrate
  ./scripts/deploy.sh --build-local         # Build local image and upload to LXC
  ./scripts/deploy.sh --seed                # Deploy, migrate, and seed data
  ./scripts/deploy.sh --dry-run             # Preview deployment steps
EOF
}

# Parse Command-line Arguments
while [[ $# -gt 0 ]]; do
  case $1 in
    --host)
      LXC_HOST="$2"
      shift 2
      ;;
    --user)
      LXC_USER="$2"
      shift 2
      ;;
    --dir)
      DEPLOY_DIR="$2"
      shift 2
      ;;
    --build-local)
      BUILD_LOCAL=true
      shift
      ;;
    --no-migrate)
      RUN_MIGRATIONS=false
      shift
      ;;
    --seed)
      RUN_SEED=true
      shift
      ;;
    --skip-healthcheck)
      SKIP_HEALTHCHECK=true
      shift
      ;;
    --dry-run)
      DRY_RUN=true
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

echo ""
echo -e "${BOLD}${GREEN}================================================================${NC}"
echo -e "${BOLD}${GREEN}   🐱 Mao (猫) Deployment Engine -> Homelab LXC (${LXC_HOST})    ${NC}"
echo -e "${BOLD}${GREEN}================================================================${NC}"
echo -e "  Target Host:     ${CYAN}${LXC_USER}@${LXC_HOST}${NC}"
echo -e "  Remote Dir:      ${CYAN}${DEPLOY_DIR}${NC}"
echo -e "  Build Mode:      ${CYAN}$([ "$BUILD_LOCAL" = true ] && echo "Local Build + Stream" || echo "Remote Build on LXC")${NC}"
echo -e "  Auto Migrate:    ${CYAN}${RUN_MIGRATIONS}${NC}"
echo -e "  Seed Database:   ${CYAN}${RUN_SEED}${NC}"
echo -e "  Dry Run:         ${CYAN}${DRY_RUN}${NC}"
echo -e "${BOLD}${GREEN}================================================================${NC}"
echo ""

SSH_KEY_OPT=""
if [ -f "${HOME}/.ssh/id_deployer" ]; then
  SSH_KEY_OPT="-i ${HOME}/.ssh/id_deployer"
fi

SSH_BASE="ssh -o BatchMode=yes -o ConnectTimeout=10 ${SSH_KEY_OPT}"
SCP_BASE="scp -o BatchMode=yes -o ConnectTimeout=10 ${SSH_KEY_OPT}"

run_remote() {
  local cmd="$1"
  if [ "$DRY_RUN" = true ]; then
    echo -e "${YELLOW}[DRY-RUN ssh]${NC} ${SSH_BASE} ${LXC_USER}@${LXC_HOST} \"${cmd}\""
  else
    ${SSH_BASE} "${LXC_USER}@${LXC_HOST}" "${cmd}"
  fi
}

run_local() {
  local cmd="$1"
  if [ "$DRY_RUN" = true ]; then
    echo -e "${YELLOW}[DRY-RUN local]${NC} ${cmd}"
  else
    eval "${cmd}"
  fi
}

# ------------------------------------------------------------------------------
# 1. Connectivity and Remote Environment Check
# ------------------------------------------------------------------------------
log_info "Testing SSH connectivity to ${LXC_USER}@${LXC_HOST}..."

if [ "$DRY_RUN" = false ]; then
  if ! ${SSH_BASE} "${LXC_USER}@${LXC_HOST}" "echo 'SSH Connected'" >/dev/null 2>&1; then
    log_error "Failed to connect to ${LXC_USER}@${LXC_HOST} via SSH."
    log_error "Please ensure your SSH key is authorized on the LXC host: ssh-copy-id ${LXC_USER}@${LXC_HOST}"
    exit 1
  fi
  log_success "SSH connection established."

  # Check Docker and Docker Compose on remote
  log_info "Checking Docker runtime on remote LXC..."
  REMOTE_DOCKER=$(${SSH_BASE} "${LXC_USER}@${LXC_HOST}" "command -v docker || true")
  if [ -z "$REMOTE_DOCKER" ]; then
    log_error "Docker is not installed on remote LXC (${LXC_HOST})!"
    log_error "Please install Docker on the LXC container before deploying."
    exit 1
  fi
  log_success "Docker is available on remote LXC."
fi

# ------------------------------------------------------------------------------
# 2. Remote Directory and Permissions Setup
# ------------------------------------------------------------------------------
log_info "Ensuring remote directory structure at ${DEPLOY_DIR}..."
run_remote "mkdir -p ${DEPLOY_DIR}/data/audio_cache ${DEPLOY_DIR}/packages"

# ------------------------------------------------------------------------------
# 3. Environment Secrets Provisioning
# ------------------------------------------------------------------------------
log_info "Verifying remote .env configuration..."
if [ "$DRY_RUN" = false ]; then
  ENV_EXISTS=$(${SSH_BASE} "${LXC_USER}@${LXC_HOST}" "[ -f ${DEPLOY_DIR}/.env ] && echo 'yes' || echo 'no'")
  if [ "$ENV_EXISTS" = "no" ]; then
    if [ -f ".env" ]; then
      log_warn "Remote .env does not exist. Copying local .env to ${LXC_HOST}:${DEPLOY_DIR}/.env..."
      ${SCP_BASE} .env "${LXC_USER}@${LXC_HOST}:${DEPLOY_DIR}/.env"
    else
      log_warn "Neither remote nor local .env exists. Initializing new .env on LXC from template..."
      ${SCP_BASE} .env.example "${LXC_USER}@${LXC_HOST}:${DEPLOY_DIR}/.env"
      run_remote "cd ${DEPLOY_DIR} && \
        HEX_KEY=\$(openssl rand -hex 32) && \
        JWT_SEC=\$(openssl rand -base64 32) && \
        SES_SEC=\$(openssl rand -base64 32) && \
        sed -i \"s|^ENCRYPTION_KEY=.*|ENCRYPTION_KEY=\${HEX_KEY}|\" .env && \
        sed -i \"s|^JWT_SECRET=.*|JWT_SECRET=\${JWT_SEC}|\" .env && \
        sed -i \"s|^SESSION_SECRET=.*|SESSION_SECRET=\${SES_SEC}|\" .env && \
        sed -i \"s|NODE_ENV=.*|NODE_ENV=production|\" .env"
      log_success "Generated new secure production secrets in remote .env."
    fi
  else
    log_info "Remote .env found and preserved."
  fi
fi

# ------------------------------------------------------------------------------
# 4. Synchronize Code or Stream Built Image
# ------------------------------------------------------------------------------
if [ "$BUILD_LOCAL" = true ]; then
  log_info "Building production Docker image locally..."
  run_local "docker build -t mao-app:latest -f Dockerfile ."
  
  log_info "Streaming image to remote LXC (${LXC_HOST})..."
  if [ "$DRY_RUN" = true ]; then
    echo -e "${YELLOW}[DRY-RUN]${NC} docker save mao-app:latest | ${SSH_BASE} ${LXC_USER}@${LXC_HOST} 'docker load'"
  else
    docker save mao-app:latest | ${SSH_BASE} "${LXC_USER}@${LXC_HOST}" "docker load"
  fi

  log_info "Syncing docker-compose configuration to remote..."
  if [ "$DRY_RUN" = false ]; then
    ${SCP_BASE} docker-compose.yml "${LXC_USER}@${LXC_HOST}:${DEPLOY_DIR}/docker-compose.yml"
  fi
else
  log_info "Syncing repository files to ${LXC_USER}@${LXC_HOST}:${DEPLOY_DIR}..."
  if command -v rsync >/dev/null 2>&1; then
    run_local "rsync -avz --delete -e \"${SSH_BASE}\" \
      --exclude 'node_modules' \
      --exclude 'packages/*/node_modules' \
      --exclude '.git' \
      --exclude 'dist' \
      --exclude 'packages/*/dist' \
      --exclude 'HSK/*.pdf' \
      --exclude 'HSK/*.rar' \
      --exclude 'data/audio_cache' \
      --exclude '.env' \
      ./ \"${LXC_USER}@${LXC_HOST}:${DEPLOY_DIR}/\""
  else
    log_warn "rsync not found, using tar over SSH..."
    run_local "tar --exclude='node_modules' --exclude='.git' --exclude='dist' --exclude='HSK' -czf - . | ${SSH_BASE} \"${LXC_USER}@${LXC_HOST}\" 'tar -xzf - -C \"${DEPLOY_DIR}\"'"
  fi
fi

# ------------------------------------------------------------------------------
# 5. Launch & Deploy Containers
# ------------------------------------------------------------------------------
log_info "Deploying containers on remote LXC..."
if [ "$BUILD_LOCAL" = true ]; then
  run_remote "cd ${DEPLOY_DIR} && docker compose up -d --remove-orphans"
else
  run_remote "cd ${DEPLOY_DIR} && docker compose build --pull && docker compose up -d --remove-orphans"
fi

# ------------------------------------------------------------------------------
# 6. Database Migrations and Seeding
# ------------------------------------------------------------------------------
if [ "$RUN_MIGRATIONS" = true ]; then
  log_info "Running database migrations inside app container..."
  # Wait for app container to be up
  sleep 3
  run_remote "cd ${DEPLOY_DIR} && docker compose exec -T app bun run packages/api/src/db/migrate.ts || docker compose exec -T app bun run db:migrate || true"
fi

if [ "$RUN_SEED" = true ]; then
  log_info "Seeding database inside app container..."
  run_remote "cd ${DEPLOY_DIR} && docker compose exec -T app bun run packages/api/src/db/seed.ts || docker compose exec -T app bun run db:seed || true"
fi

# ------------------------------------------------------------------------------
# 7. Health Check Verification
# ------------------------------------------------------------------------------
if [ "$SKIP_HEALTHCHECK" = false ] && [ "$DRY_RUN" = false ]; then
  log_info "Waiting for Mao application health check..."
  MAX_WAIT=30
  WAITED=0
  HEALTHY=false

  while [ $WAITED -lt $MAX_WAIT ]; do
    if curl -s -f "http://${LXC_HOST}:${APP_PORT}/health" >/dev/null 2>&1 || \
       curl -s -f "http://${LXC_HOST}:${APP_PORT}/api/health" >/dev/null 2>&1 || \
       ${SSH_BASE} "${LXC_USER}@${LXC_HOST}" "curl -s -f http://localhost:${APP_PORT}/health" >/dev/null 2>&1 || \
       ${SSH_BASE} "${LXC_USER}@${LXC_HOST}" "curl -s -f http://localhost:${APP_PORT}/api/health" >/dev/null 2>&1; then
      HEALTHY=true
      break
    fi
    sleep 2
    WAITED=$((WAITED + 2))
    echo -n "."
  done
  echo ""

  if [ "$HEALTHY" = true ]; then
    log_success "Mao application is HEALTHY and responding at http://${LXC_HOST}:${APP_PORT}/health"
  else
    log_warn "Healthcheck timed out or returned non-200. Fetching container logs..."
    ${SSH_BASE} "${LXC_USER}@${LXC_HOST}" "cd ${DEPLOY_DIR} && docker compose logs --tail=40 app"
  fi
fi

echo ""
echo -e "${BOLD}${GREEN}================================================================${NC}"
echo -e "${BOLD}${GREEN}   ✅ Mao (猫) Deployment Complete!                             ${NC}"
echo -e "${BOLD}${GREEN}================================================================${NC}"
echo -e "  Local Network URL:   ${CYAN}http://${LXC_HOST}:${APP_PORT}${NC}"
echo -e "  Health Endpoint:     ${CYAN}http://${LXC_HOST}:${APP_PORT}/api/health${NC}"
echo -e "  Remote Directory:    ${CYAN}${DEPLOY_DIR}${NC}"
echo -e ""
echo -e "${BOLD}Cloudflare Tunnel Configuration Reminder:${NC}"
echo -e "  Ensure your cloudflared tunnel routes public HTTPS traffic to:"
echo -e "  ${YELLOW}http://${LXC_HOST}:${APP_PORT}${NC}"
echo -e "${BOLD}${GREEN}================================================================${NC}"
echo ""
