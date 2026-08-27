# Mao (猫) - Production Infrastructure & Deployment Guide

This document provides complete instructions for deploying **Mao (猫) Mandarin Flashcards** to a Proxmox LXC container (`10.20.20.11`) exposed securely to the internet through **Cloudflare Tunnels**.

---

## 1. Architecture Overview

```
                          [ Internet Users ]
                                  │
                                  ▼ HTTPS (Port 443)
                    [ Cloudflare Edge Network ]
                    (SSL / WAF / DDoS Protection)
                                  │
                                  ▼ Encrypted Tunnel (cloudflared)
                   [ Homelab LXC (10.20.20.11) ]
                                  │
                                  ▼ HTTP (Port 4000)
    ┌─────────────────────────── mao-app ───────────────────────────┐
    │                                                               │
    │   • React 19 Frontend SPA (Served statically)                │
    │   • Bun 1.4 + Elysia API Gateway                              │
    │   • Edge TTS Audio Cache Engine (/data/audio_cache)           │
    │   • AES-256-GCM Credential Vault                             │
    │                                                               │
    └───────────────────────────────┬───────────────────────────────┘
                                    │ Internal Docker Bridge
                                    ▼ Port 5432
    ┌───────────────────────── mao-postgres ────────────────────────┐
    │                                                               │
    │   • PostgreSQL 16 Alpine                                      │
    │   • Spaced Repetition (SM-2) & Card Database                  │
    │   • Persistent Volume: mao_pg_data (/var/lib/postgresql/data) │
    │                                                               │
    └───────────────────────────────────────────────────────────────┘
```

---

## 2. Directory & Volume Layout

- **Application Root**: `/opt/mao` (on LXC `10.20.20.11`)
- **Docker Volumes**:
  - `mao_pg_data` -> `/var/lib/postgresql/data` (PostgreSQL database files)
  - `mao_audio_cache` -> `/data/audio_cache` (Persistent cache for Microsoft Edge TTS `.mp3` files)

---

## 3. Environment Variables Reference

| Variable | Description | Default / Example |
| :--- | :--- | :--- |
| `NODE_ENV` | Environment mode | `production` |
| `PORT` | Container HTTP port | `4000` |
| `APP_BASE_URL` | Public HTTPS URL (used for OAuth & callbacks) | `https://mao.yourdomain.com` |
| `DATABASE_URL` | PostgreSQL connection string | `postgres://mao:secret@postgres:5432/mao` |
| `ENCRYPTION_KEY` | 64 hex characters (256-bit AES-256-GCM) | `openssl rand -hex 32` |
| `JWT_SECRET` | Secret for signing JWT authentication tokens | `openssl rand -base64 32` |
| `SESSION_SECRET` | Secret for cookie session validation | `openssl rand -base64 32` |
| `GOOGLE_CLIENT_ID` | Google OAuth 2.0 Client ID | `*.apps.googleusercontent.com` |
| `GOOGLE_CLIENT_SECRET` | Google OAuth 2.0 Client Secret | `your-google-client-secret` |
| `GITHUB_CLIENT_ID` | GitHub OAuth App Client ID | `your-github-client-id` |
| `GITHUB_CLIENT_SECRET` | GitHub OAuth App Client Secret | `your-github-client-secret` |
| `AUDIO_CACHE_DIR` | Cache directory path inside container | `/data/audio_cache` |
| `DEFAULT_TTS_VOICE_ZH`| Default Chinese TTS voice | `zh-CN-XiaoxiaoNeural` |

---

## 4. Proxmox LXC Container Prerequisites

To run Docker inside a Proxmox LXC container:
1. Ensure the LXC container has **Nesting** and **keyctl** enabled in Proxmox:
   ```bash
   # On Proxmox host (e.g. /etc/pve/lxc/<CTID>.conf):
   features: nesting=1,keyctl=1
   ```
2. In the LXC container (`10.20.20.11`):
   ```bash
   apt-get update && apt-get install -y ca-certificates curl gnupg rsync
   curl -fsSL https://get.docker.com | sh
   systemctl enable --now docker
   ```

---

## 5. Cloudflare Tunnel Configuration

If running `cloudflared` on your gateway or within the homelab network:

### `/etc/cloudflared/config.yml` Example:
```yaml
tunnel: <TUNNEL_UUID>
credentials-file: /etc/cloudflared/<TUNNEL_UUID>.json

ingress:
  - hostname: mao.yourdomain.com
    service: http://10.20.20.11:4000
    originRequest:
      noTLSVerify: true
      http2Origin: true
  - service: http_status:404
```

### DNS Routing:
Create a CNAME record in Cloudflare Dashboard:
- `mao.yourdomain.com` -> `<TUNNEL_UUID>.cfargotunnel.com`

---

## 6. Deployment Workflow

### Automatic One-Command Deployment:
From your development workstation:
```bash
# Standard deployment (syncs repository, builds on LXC, runs migrations)
./scripts/deploy.sh

# Deploy with database seeding
./scripts/deploy.sh --seed

# Build locally and stream image (useful if LXC is CPU-constrained)
./scripts/deploy.sh --build-local
```

### Manual Deployment:
```bash
# 1. SSH to LXC
ssh root@10.20.20.11

# 2. Enter project folder
cd /opt/mao

# 3. Build & start containers
docker compose build --pull
docker compose up -d

# 4. Run migrations
docker compose exec app bun run packages/api/src/db/migrate.ts

# 5. Check health
curl -f http://localhost:4000/api/health
```

---

## 7. Backup & Recovery

### PostgreSQL Backup:
```bash
docker compose exec -T postgres pg_dump -U mao mao | gzip > /opt/mao/backups/mao_db_$(date +%Y%m%d_%H%M%S).sql.gz
```

### PostgreSQL Restore:
```bash
gunzip -c /opt/mao/backups/mao_db_backup.sql.gz | docker compose exec -T postgres psql -U mao -d mao
```

### Audio Cache Backup:
```bash
tar -czf /opt/mao/backups/audio_cache_$(date +%Y%m%d).tar.gz -C /var/lib/docker/volumes/mao_audio_cache/_data .
```
