# ==============================================================================
# Stage 1: Base image
# ==============================================================================
FROM oven/bun:alpine AS base
WORKDIR /app

# ==============================================================================
# Stage 2: Dependencies (Workspace-aware layer caching)
# ==============================================================================
FROM base AS dependencies

# Copy package manifests across monorepo workspaces
COPY package.json bun.lock* ./
COPY packages/shared/package.json ./packages/shared/
COPY packages/api/package.json ./packages/api/
COPY packages/web/package.json ./packages/web/

# Install dependencies (including build tools for frontend)
RUN bun install --frozen-lockfile || bun install

# ==============================================================================
# Stage 3: Builder (Compile shared types, frontend SPA, and prepare assets)
# ==============================================================================
FROM dependencies AS builder

# Copy TypeScript configuration and workspace source files
COPY tsconfig.json ./
COPY data ./data
COPY packages/shared ./packages/shared
COPY packages/api ./packages/api
COPY packages/web ./packages/web

# Set production environment for frontend bundling
ENV NODE_ENV=production

# Build React web SPA into packages/web/dist
RUN cd packages/web && bun run build

# ==============================================================================
# Stage 4: Production Runner (Lean, secure, non-root)
# ==============================================================================
FROM base AS runner

# Install essential runtime tools:
# - ca-certificates: TLS verification for Edge TTS, OAuth (Google/GitHub), LLM APIs
# - tzdata: Accurate timezone support for spaced repetition scheduling
# - wget & curl: Health checks and network diagnostic utilities
RUN apk add --no-cache ca-certificates tzdata wget curl

# Environment configuration
ENV NODE_ENV=production \
    PORT=4000 \
    AUDIO_CACHE_DIR=/data/audio_cache

WORKDIR /app

# Create necessary runtime directories and configure non-root permissions
RUN mkdir -p /data/audio_cache /app/data && \
    chown -R bun:bun /data/audio_cache /app

# Copy root workspace manifests
COPY --from=builder --chown=bun:bun /app/package.json /app/bun.lock* ./
COPY --from=builder --chown=bun:bun /app/packages/shared/package.json ./packages/shared/
COPY --from=builder --chown=bun:bun /app/packages/api/package.json ./packages/api/
COPY --from=builder --chown=bun:bun /app/packages/web/package.json ./packages/web/

# Copy installed node_modules
COPY --from=builder --chown=bun:bun /app/node_modules ./node_modules
COPY --from=builder --chown=bun:bun /app/packages/shared/node_modules ./packages/shared/node_modules
COPY --from=builder --chown=bun:bun /app/packages/api/node_modules ./packages/api/node_modules

# Copy application source code and built frontend distribution
COPY --from=builder --chown=bun:bun /app/tsconfig.json ./tsconfig.json
COPY --from=builder --chown=bun:bun /app/data ./data
COPY --from=builder --chown=bun:bun /app/packages/shared ./packages/shared
COPY --from=builder --chown=bun:bun /app/packages/api ./packages/api
COPY --from=builder --chown=bun:bun /app/packages/web/dist ./packages/web/dist

# Expose API and frontend application port
EXPOSE 4000

# Persistent storage volume for Edge TTS audio files
VOLUME ["/data/audio_cache"]

# Switch to standard non-root bun user for security
USER bun

# Container Healthcheck (verifies API responsiveness)
HEALTHCHECK --interval=15s --timeout=5s --start-period=15s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:4000/api/health || exit 1

# Start the fullstack Elysia backend server
CMD ["bun", "run", "packages/api/src/index.ts"]
