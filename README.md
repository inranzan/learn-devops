# DevOps Foundations — Learn Git, Docker, CI/CD & Kubernetes End-to-End

A hands-on, beginner-friendly learning repository built around one real-life microservice (**TaskFlow API**) so you can see how **Git**, **Docker**, **CI/CD Pipelines**, and **Kubernetes** work together in real engineering teams—not just as isolated commands.

---

## How Everything Connects in Real Life

```text
1. GIT (Code & History)         2. DOCKER (Package)             3. CI/CD (Automate)          4. KUBERNETES (Scale & Heal)
-----------------------         -------------------             -------------------          ----------------------------
Write code & tests in app/ ---> docker/Dockerfile packages ---> .github/workflows/ci.yml --> k8s/ runs 3+ self-healing Pods
Branch, commit, open PR         app/ into an immutable image    tests + pushes via cd.yml    with rolling updates & HPA
```

---

## Learning Roadmap: What to Learn From Which File

Follow the phases in order if you are a beginner. Every file below is heavily commented and paired with real commands and scenarios.

### Phase 0 — Explore the Sample Application (`app/`)
> A zero-dependency Node.js REST API so you can run real tests and containers immediately.

| File | What You Will Learn |
| :--- | :--- |
| [`app/package.json`](./app/package.json) | Node.js project scripts (`start`, `dev`, `test`, `check`) used by developers, Docker, and CI. |
| [`app/src/server.js`](./app/src/server.js) | HTTP endpoints (`/health`, `/tasks`), reading `process.env`, and graceful `SIGTERM` shutdown for Docker. |
| [`app/src/store.js`](./app/src/store.js) | Clean, isolated business logic that is easy to unit-test. |
| [`app/test/app.test.js`](./app/test/app.test.js) | Automated unit & live HTTP integration tests (`node --test`) that guard your CI pipeline. |
| [`app/.env.example`](./app/.env.example) | How apps separate configuration/secrets from source code. |

---

### Phase 1 — Master Git (`git/` + Root Configs)
> Learn version control, branching, stashing, conflict resolution, safe undos, and release tagging.

| File | What You Will Learn |
| :--- | :--- |
| [`git/README.md`](./git/README.md) | Complete Git guide: 4-zone mental model, all essential commands, `merge` vs `rebase`, `stash`/`reset`/`revert`/`reflog`, + **Real-Life Hotfix & Conflict Scenario**. |
| [`git/commit-conventions.md`](./git/commit-conventions.md) | Conventional Commits (`feat:`, `fix:`, `ci:`), good vs bad messages, and a Pull Request checklist. |
| [`git/hooks/pre-commit.sample`](./git/hooks/pre-commit.sample) | Client-side Git hook that blocks `.env` secret leaks and failing tests before a commit is created. |
| [`.gitignore`](./.gitignore) | Prevents `node_modules/`, `.env` secrets, logs, and OS junk from entering Git history. |
| [`.gitattributes`](./.gitattributes) | Prevents Windows (`CRLF`) vs Linux (`LF`) line-ending bugs inside Docker & CI scripts. |

---

### Phase 2 — Master Docker & Compose (`docker/`)
> Package the app reliably so it runs identically on your laptop, in CI, and in production.

| File | What You Will Learn |
| :--- | :--- |
| [`docker/README.md`](./docker/README.md) | Docker mental model, all essential `docker` & `docker compose` commands, layer caching, + **Real-Life Multi-Container Debugging Scenario**. |
| [`docker/Dockerfile`](./docker/Dockerfile) | Production **multi-stage** Dockerfile: Alpine base, dependency caching, non-root `USER node`, `HEALTHCHECK`, and exec-form `CMD`. |
| [`docker/Dockerfile.dev`](./docker/Dockerfile.dev) | Development Dockerfile using `node --watch` for fast local iteration. |
| [`docker/compose.yaml`](./docker/compose.yaml) | Multi-container stack (`api` + `postgres` + `redis`) with `depends_on` healthchecks, persistent `pgdata` volume, and bridge networking. |
| [`docker/.dockerignore`](./docker/.dockerignore) & [`app/.dockerignore`](./app/.dockerignore) | Keeps `.git`, `.env`, and `node_modules` out of Docker build contexts for faster, safer builds. |

---

### Phase 3 — Master CI/CD Pipelines (`.github/workflows/` + `cicd/`)
> Automate testing, container verification, registry publishing, and staged deployments.

| File | What You Will Learn |
| :--- | :--- |
| [`cicd/README.md`](./cicd/README.md) | CI vs Continuous Delivery vs Continuous Deployment, GitHub Actions YAML anatomy, `gh` CLI debugging commands, + **Real-Life Bug-Catch & Rollback Scenario**. |
| [`.github/workflows/ci.yml`](./.github/workflows/ci.yml) | **Workflow 1 (CI):** Runs on PRs & pushes -> runs `npm run check` & `npm test` -> builds Docker image -> boots container & curls `/health`. |
| [`.github/workflows/cd.yml`](./.github/workflows/cd.yml) | **Workflow 2 (CD):** Runs on `main`, `v*.*.*` tags, or manual trigger -> pushes tagged image to `ghcr.io` -> deploys Staging -> gates Production. |
| [`cicd/local-ci-check.ps1`](./cicd/local-ci-check.ps1) | Windows PowerShell script to run CI checks locally *before* `git push`. |
| [`cicd/local-ci-check.sh`](./cicd/local-ci-check.sh) | macOS/Linux/Git Bash script to run CI checks locally *before* `git push`. |

---

### Phase 4 — Master Kubernetes (`k8s/`)
> Learn what Kubernetes is, **why** it exists beyond Docker Compose, **when to use (and skip) it**, and how to run self-healing, zero-downtime workloads.

| File | What You Will Learn |
| :--- | :--- |
| [`k8s/README.md`](./k8s/README.md) | Complete Kubernetes guide: why K8s exists, when to use vs. skip it, Compose vs. K8s mapping, `kubectl` commands, + **Real-Life Zero-Downtime Rollout & Rollback Scenario**. |
| [`k8s/namespace.yaml`](./k8s/namespace.yaml) | How `Namespace` isolates environments/teams inside one cluster. |
| [`k8s/configmap.yaml`](./k8s/configmap.yaml) | Separating non-sensitive runtime settings (`NODE_ENV`, `PORT`, `APP_VERSION`) from the container image. |
| [`k8s/secret.yaml`](./k8s/secret.yaml) | Template showing how sensitive connection strings are passed (plus security rules). |
| [`k8s/deployment.yaml`](./k8s/deployment.yaml) | 3-replica `Deployment` with zero-downtime `RollingUpdate`, CPU/memory limits, `readinessProbe`, and `livenessProbe`. |
| [`k8s/service.yaml`](./k8s/service.yaml) | `Service` giving ephemeral Pods a stable DNS name and load balancing. |
| [`k8s/hpa.yaml`](./k8s/hpa.yaml) | `HorizontalPodAutoscaler` scaling Pods automatically from 2 to 6 based on CPU load. |

---

### Complete Readable Command Handbook
| File | What You Will Learn |
| :--- | :--- |
| [`COMMANDS_GUIDE.md`](./COMMANDS_GUIDE.md) | **Narrative, plain-English reading guide** explaining every Docker, Docker Compose, Git, GitHub (`gh`), and Kubernetes (`kubectl`) command, flag, and real-world usage. |

---

## Quick-Start Hands-On Lab (Try It Yourself!)

### 1. Run the App & Tests Locally (Requires Node.js >= 20)

```bash
cd app
npm run check
npm test
npm start
```

In another terminal, test the live API:

```bash
curl http://localhost:3000/health
curl http://localhost:3000/tasks
curl -X POST http://localhost:3000/tasks -H "Content-Type: application/json" -d '{"title":"Finish DevOps lab"}'
```

### 2. Run the Local Pre-Push CI Script

```powershell
# Windows PowerShell (from repo root)
.\cicd\local-ci-check.ps1
```

```bash
# macOS / Linux / Git Bash (from repo root)
sh cicd/local-ci-check.sh
```

### 3. Build & Run With Docker / Docker Compose (Requires Docker)

```bash
# Build & run single container
docker build -f docker/Dockerfile -t taskflow-api:1.0.0 ./app
docker run -d --name taskflow -p 3000:3000 taskflow-api:1.0.0
curl http://localhost:3000/health
docker rm -f taskflow

# Or run the full stack (API + PostgreSQL + Redis)
docker compose -f docker/compose.yaml up -d --build
docker compose -f docker/compose.yaml ps
docker compose -f docker/compose.yaml down
```

### 4. Practice the Full Git -> Docker -> CI/CD Loop

1. Create a feature branch: `git switch -c feat/my-change`
2. Edit [`app/src/server.js`](./app/src/server.js) or [`app/test/app.test.js`](./app/test/app.test.js).
3. Run local CI: `sh cicd/local-ci-check.sh` (or `.\cicd\local-ci-check.ps1`).
4. Commit using Conventional Commits: `git add -A && git commit -m "feat(api): describe your change"`
5. Push and open a Pull Request: `git push -u origin feat/my-change` — watch [`.github/workflows/ci.yml`](./.github/workflows/ci.yml) run automatically!
6. After merging to `main`, push a tag (`git tag -a v1.0.1 -m "Release v1.0.1" && git push origin v1.0.1`) to see [`.github/workflows/cd.yml`](./.github/workflows/cd.yml) in action.

### 5. Deploy & Scale With Kubernetes (Requires `kubectl` + Local Cluster)

```bash
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/
kubectl get pods -n taskflow -w
kubectl port-forward svc/taskflow-api 8080:80 -n taskflow
curl http://localhost:8080/health
kubectl delete -f k8s/
```

---

## Essential Command Cheat Sheet

> Want full plain-English explanations of what every command and flag does? Read [`COMMANDS_GUIDE.md`](./COMMANDS_GUIDE.md).

| Tool | Daily Must-Know Commands |
| :--- | :--- |
| **Git** | `git status` · `git switch -c <branch>` · `git add -p` · `git commit -m "type: msg"` · `git pull --rebase` · `git stash` · `git revert <sha>` · `git log --oneline --graph` |
| **Docker** | `docker build -f docker/Dockerfile -t app:1.0 ./app` · `docker run -d -p 3000:3000 app:1.0` · `docker ps` · `docker logs -f <id>` · `docker exec -it <id> sh` · `docker compose -f docker/compose.yaml up -d --build` · `docker compose -f docker/compose.yaml down` |
| **CI/CD (`gh`)** | `gh workflow list` · `gh run list` · `gh run watch` · `gh run view <id> --log-failed` · `gh workflow run cd.yml` |
| **Kubernetes (`kubectl`)** | `kubectl apply -f k8s/` · `kubectl get pods -n taskflow` · `kubectl describe pod <name> -n taskflow` · `kubectl logs -f deployment/taskflow-api -n taskflow` · `kubectl port-forward svc/taskflow-api 8080:80 -n taskflow` · `kubectl rollout undo deployment/taskflow-api -n taskflow` |
