#!/usr/bin/env sh
# =============================================================================
# Local CI Check (macOS / Linux / Git Bash)
# Run this BEFORE `git push` to catch issues early—mirrors .github/workflows/ci.yml
# Usage: sh cicd/local-ci-check.sh
# =============================================================================

set -e

echo "==> [1/3] Running Node syntax check..."
(cd app && npm run check)

echo "==> [2/3] Running unit & HTTP API tests..."
(cd app && npm test)

echo "==> [3/3] Checking Docker availability (optional)..."
if command -v docker >/dev/null 2>&1; then
  echo "Docker found! Building image..."
  docker build -f docker/Dockerfile -t taskflow-api:local-ci ./app
else
  echo "Docker not installed locally; skipping container build step."
fi

echo "==> Local CI checks passed!"
