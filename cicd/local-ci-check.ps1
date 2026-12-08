# =============================================================================
# Local CI Check (Windows PowerShell)
# Run this BEFORE `git push` to catch issues early—mirrors .github/workflows/ci.yml
# Usage: .\cicd\local-ci-check.ps1
# =============================================================================

$ErrorActionPreference = "Stop"

Write-Host "==> [1/3] Running Node syntax check..." -ForegroundColor Cyan
Push-Location app
try {
    npm run check
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

    Write-Host "==> [2/3] Running unit & HTTP API tests..." -ForegroundColor Cyan
    npm test
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}
finally {
    Pop-Location
}

Write-Host "==> [3/3] Checking Docker availability (optional)..." -ForegroundColor Cyan
if (Get-Command docker -ErrorAction SilentlyContinue) {
    Write-Host "Docker found! Building image..."
    docker build -f docker/Dockerfile -t taskflow-api:local-ci ./app
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}
else {
    Write-Host "Docker not installed locally; skipping container build step." -ForegroundColor Yellow
}

Write-Host "==> Local CI checks passed!" -ForegroundColor Green
