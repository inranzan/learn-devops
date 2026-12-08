# =============================================================================
# Production Dockerfile (Multi-Stage Build)
# Build from repo root:
#   docker build -f docker/Dockerfile -t taskflow-api:1.0.0 ./app
# =============================================================================

# -----------------------------------------------------------------------------
# STAGE 1: deps — Install only production dependencies cleanly
# -----------------------------------------------------------------------------
FROM node:22-alpine AS deps

# Set working directory inside the container
WORKDIR /app

# Copy package manifests FIRST (Docker caches this layer unless package.json changes!)
COPY package*.json ./

# Install production-only dependencies (mkdir ensures node_modules exists even with 0 deps)
RUN if [ -f package-lock.json ]; then npm ci --omit=dev; else npm install --omit=dev; fi && mkdir -p /app/node_modules


# -----------------------------------------------------------------------------
# STAGE 2: runner — Tiny, hardened production image
# -----------------------------------------------------------------------------
FROM node:22-alpine AS runner

# Metadata labels (OCI standard)
LABEL org.opencontainers.image.title="taskflow-api" \
      org.opencontainers.image.description="TaskFlow learning API"

# Set production environment defaults
ENV NODE_ENV=production \
    PORT=3000 \
    APP_VERSION=1.0.0

WORKDIR /app

# Copy production node_modules from Stage 1 (no build tools or devDeps!)
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY src/ ./src/

# Security best practice: NEVER run containers as root in production.
# The official node:alpine image includes a built-in non-root user named "node".
RUN chown -R node:node /app
USER node

# Documents which port the app listens on (does NOT publish it by itself; use -p 3000:3000)
EXPOSE 3000

# Docker periodically checks if the app is truly healthy, not just "process running"
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

# Use exec-form JSON array so Node receives SIGTERM directly on `docker stop`
CMD ["node", "src/server.js"]
