# CI/CD Pipelines Mastery Guide (GitHub Actions)

**CI/CD** automates everything that happens *after* you run `git push`: testing your code, building a Docker image, verifying it starts cleanly, and deploying it safely to staging and production.

---

## 1. CI vs. Continuous Delivery vs. Continuous Deployment

```text
  git push / PR        Automated Tests       Docker Build & Push       Staging Deploy         Production Deploy
 [ Developer ]  --->  [ Job: test ]    --->  [ Job: build-push ] ---> [ Staging Env ]  --?--> [ Production Env ]
                      \___________________/                           \________________/
                       Continuous Integration                          Continuous Delivery (manual approval)
                                                                       OR Continuous Deployment (fully auto)
```

| Term | What it does | Workflow in this repo |
| :--- | :--- | :--- |
| **CI (Continuous Integration)** | Runs on every PR & push: lints, runs tests, builds & smoke-tests the Docker container so broken code never merges into `main`. | [`ci.yml`](../.github/workflows/ci.yml) |
| **CD (Continuous Delivery)** | Runs on `main` or release tags (`v*.*.*`): pushes versioned Docker image to `ghcr.io`, deploys to Staging, and gates Production behind approval or tag. | [`cd.yml`](../.github/workflows/cd.yml) |

---

## 2. Anatomy of a GitHub Actions Workflow

Every `.yml` file inside `.github/workflows/` follows this structure:

| YAML Key | Meaning | Example from `ci.yml` / `cd.yml` |
| :--- | :--- | :--- |
| `name:` | Display name in the GitHub Actions tab | `CI - Test & Docker Verify` |
| `on:` | Events that trigger the pipeline | `push`, `pull_request`, `tags: ["v*.*.*"]`, `workflow_dispatch` |
| `concurrency:` | Cancels outdated runs when you push a new commit to the same PR | `cancel-in-progress: true` |
| `permissions:` | Least-privilege security scope for `GITHUB_TOKEN` | `contents: read`, `packages: write` |
| `jobs:` | Independent stages running on fresh cloud VMs | `test`, `docker-verify`, `build-and-push`, `deploy-staging` |
| `needs:` | Orders jobs so Job B only runs if Job A passes | `needs: test` |
| `runs-on:` | Runner OS image | `ubuntu-latest` |
| `steps:` | Sequential commands (`run:`) or reusable plugins (`uses:`) | `actions/checkout@v4`, `npm test` |
| `secrets:` | Encrypted credentials injected at runtime (never hardcoded!) | `${{ secrets.GITHUB_TOKEN }}` |
| `environment:` | Deployment target with protection rules & manual reviewers | `name: production` |

---

## 3. Essential CI/CD Commands (`gh` CLI + Local Verification)

### A. Run CI Locally Before Pushing

Save time and avoid "red X" commits on GitHub by running the exact CI checks locally first:

```powershell
# Windows PowerShell
.\cicd\local-ci-check.ps1
```

```bash
# macOS / Linux / Git Bash
sh cicd/local-ci-check.sh
```

### B. Manage & Debug GitHub Actions Using GitHub CLI (`gh`)

| Command | What it does | Example |
| :--- | :--- | :--- |
| `gh workflow list` | Lists all workflows in `.github/workflows/` | `gh workflow list` |
| `gh workflow run <file>` | Manually triggers a `workflow_dispatch` pipeline | `gh workflow run cd.yml -f deploy_env=staging` |
| `gh run list` | Shows recent pipeline runs & pass/fail status | `gh run list --limit 10` |
| `gh run watch` | Streams live progress of the currently running job | `gh run watch` |
| `gh run view <id> --log-failed` | Prints only the failing step's logs | `gh run view 12345678 --log-failed` |
| `gh run rerun <id> --failed` | Re-runs only failed jobs (great for flaky network steps) | `gh run rerun 12345678 --failed` |
| `gh secret set <NAME>` | Safely uploads an API key/password to GitHub Secrets | `gh secret set PROD_SSH_KEY < ~/.ssh/id_ed25519` |

---

## 4. Deep Dive Into Our Two Workflows

### Workflow 1: [`ci.yml`](../.github/workflows/ci.yml) (The Gatekeeper)
1. Triggers on every **Pull Request** targeting `main` and every **push** to `main` or `develop`.
2. **Job `test`**: Checks out code, sets up Node.js 22, runs `npm run check` and `npm test`.
3. **Job `docker-verify`** (`needs: test`): Builds [`docker/Dockerfile`](../docker/Dockerfile) using GitHub Actions layer caching (`type=gha`), starts a real container, curls `http://127.0.0.1:3000/health` to confirm it actually boots and responds `200 OK`, then cleans up (`if: always()`).

### Workflow 2: [`cd.yml`](../.github/workflows/cd.yml) (The Release Engine)
1. Triggers on pushes to `main`, release tags (`v1.0.0`), or manual trigger (`workflow_dispatch`).
2. **Job `build-and-push`**: Logs into `ghcr.io` using `GITHUB_TOKEN`, generates semantic/SHA tags via `docker/metadata-action@v5`, builds and pushes the image, and outputs an immutable `sha256` digest.
3. **Job `deploy-staging`**: Automatically deploys every `main` build to the `staging` environment.
4. **Job `deploy-production`**: Runs **only** on version tags (`v*.*.*`) or when `deploy_env == 'production'` is manually selected, allowing team lead approval via GitHub Environment protection rules.

---

## 5. Real-Life Scenario: Catching a Bug Before Prod & Rolling Back Safely

### Part A — How CI Saves Production
1. A developer creates branch `feat/delete-task`, accidentally breaks `GET /health` in `app/src/server.js`, and opens a PR.
2. GitHub triggers [`ci.yml`](../.github/workflows/ci.yml).
3. `test` fails on `GET /health returns 200 ok` — GitHub blocks the **Merge** button automatically!
4. The developer inspects logs (`gh run view --log-failed`), fixes the bug, runs `.\cicd\local-ci-check.ps1` locally, pushes again, and gets a green check.

### Part B — Shipping a Versioned Release & Rolling Back
1. After merging to `main`, `cd.yml` deploys to **Staging** automatically.
2. Team verifies Staging, then tags the release in Git:
   ```bash
   git tag -a v1.1.0 -m "Release v1.1.0"
   git push origin v1.1.0
   ```
3. `cd.yml` builds `ghcr.io/<owner>/<repo>/taskflow-api:1.1.0`, deploys to Staging, and triggers **Production** deployment.
4. **If v1.1.0 has a runtime issue in production**, you don't panic-edit code on the server:
   - **Option 1 (Instant Container Rollback):** Redeploy the previous immutable image tag `1.0.0` (or previous `sha-...` digest) via `workflow_dispatch` or your container orchestrator.
   - **Option 2 (Git Rollback):** Run `git revert <bad-commit>` on `main`, push, and let CI/CD roll forward cleanly.

---

## 6. Related Files

- [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) — Automated test + Docker container smoke test workflow.
- [`.github/workflows/cd.yml`](../.github/workflows/cd.yml) — Image registry push + Staging & Production deployment workflow.
- [`local-ci-check.ps1`](./local-ci-check.ps1) — PowerShell script to mirror CI checks locally.
- [`local-ci-check.sh`](./local-ci-check.sh) — Bash/POSIX script to mirror CI checks locally.
- [`../COMMANDS_GUIDE.md`](../COMMANDS_GUIDE.md#37-monitoring--triggering-cicd-pipelines-gh-workflow--gh-run) — Readable guide to `gh` CLI workflow, PR, release, and secret commands.
- [`../README.md`](../README.md) — Back to the master DevOps learning roadmap.
