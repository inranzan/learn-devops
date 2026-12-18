# Docker & Docker Compose Mastery Guide

Docker packages your application **and everything it needs to run** (Node.js runtime, OS libraries, config) into a portable unit called a **container**. If it runs in Docker on your laptop, it runs identically in GitHub Actions and in production.

---

## 1. The 5-Concept Mental Model

```text
  Dockerfile            docker build             Docker Image           docker run           Container
 (Text Recipe)  ----------------------------->  (Read-Only Blueprint) --------------> (Live Running Process)
                                                                                              |
                                                                          +-------------------+-------------------+
                                                                          |                                       |
                                                                          v                                       v
                                                                   Docker Volume                           Docker Network
                                                                (Persistent Disk)                     (Private Service DNS)
```

| Concept | Analogy | In This Repo |
| :--- | :--- | :--- |
| **Dockerfile** | A cooking recipe | [`Dockerfile`](./Dockerfile) (prod) & [`Dockerfile.dev`](./Dockerfile.dev) (dev) |
| **Image** | A frozen cake / class definition | Built as `taskflow-api:1.0.0` |
| **Container** | A running instance of the image | `taskflow-api` running `node src/server.js` |
| **Volume** | External USB drive (survives restarts) | `pgdata` in [`compose.yaml`](./compose.yaml) |
| **Network** | Private Wi-Fi where containers find each other by name | `taskflow-net` (`api` reaches `db:5432` & `cache:6379`) |

---

## 2. Essential Docker CLI Commands

### A. Building & Inspecting Images

| Command | What it does | Example |
| :--- | :--- | :--- |
| `docker build -f <file> -t <name>:<tag> <context>` | Builds an image from a Dockerfile | `docker build -f docker/Dockerfile -t taskflow-api:1.0.0 ./app` |
| `docker images` | Lists local images and sizes | `docker images` |
| `docker history <image>` | Shows image layers & sizes | `docker history taskflow-api:1.0.0` |
| `docker rmi <image>` | Deletes an image | `docker rmi taskflow-api:1.0.0` |

### B. Running & Managing Containers

| Command | What it does | Example |
| :--- | :--- | :--- |
| `docker run -d -p 3000:3000 --name api <image>` | Starts container in background (`-d`) with port mapping | `docker run -d -p 3000:3000 --name api taskflow-api:1.0.0` |
| `docker run --rm -e PORT=4000 -p 4000:4000 <image>` | Runs with custom env var and auto-deletes on exit | `docker run --rm -e APP_VERSION=2.0.0 -p 3000:3000 taskflow-api:1.0.0` |
| `docker ps` | Lists currently running containers | `docker ps -a` (includes stopped containers) |
| `docker logs -f <container>` | Streams stdout/stderr logs live | `docker logs -f --tail 50 api` |
| `docker exec -it <container> sh` | Opens an interactive shell inside a running container | `docker exec -it api sh` |
| `docker inspect <container>` | Prints full JSON config, IP, healthcheck status | `docker inspect --format='{{.State.Health.Status}}' api` |
| `docker stop <container>` | Sends `SIGTERM` for graceful shutdown | `docker stop api` |
| `docker rm <container>` | Removes a stopped container (`-f` forces stop+rm) | `docker rm -f api` |

### C. Volumes, Networks & Cleanup

| Command | What it does | Example |
| :--- | :--- | :--- |
| `docker volume ls` | Lists persistent volumes | `docker volume ls` |
| `docker network ls` | Lists Docker networks | `docker network ls` |
| `docker system df` | Shows disk space used by Docker | `docker system df` |
| `docker system prune` | Removes unused containers, networks & dangling images | `docker system prune -f` |

---

## 3. Essential Docker Compose Commands

Docker Compose starts **multiple connected containers** (`api` + `db` + `cache`) with one command using [`compose.yaml`](./compose.yaml).

Run these from the **repository root**:

| Command | What it does |
| :--- | :--- |
| `docker compose -f docker/compose.yaml up -d --build` | Builds `api`, pulls `postgres` & `redis`, and starts everything in background |
| `docker compose -f docker/compose.yaml ps` | Checks status & health of all services |
| `docker compose -f docker/compose.yaml logs -f api` | Follows logs for the `api` service only |
| `docker compose -f docker/compose.yaml exec db psql -U taskflow` | Opens a Postgres SQL shell inside the `db` container |
| `docker compose -f docker/compose.yaml restart api` | Restarts only the `api` container |
| `docker compose -f docker/compose.yaml down` | Stops & removes containers + network (**keeps `pgdata` volume!**) |
| `docker compose -f docker/compose.yaml down -v` | Stops everything **AND deletes database volumes** (fresh reset) |

---

## 4. Why `docker/Dockerfile` Is Written the Way It Is

1. **Alpine base (`node:22-alpine`)**: ~50 MB base vs ~1 GB full Debian image -> faster CI pushes and smaller attack surface.
2. **Layer Caching**: `COPY package*.json ./` comes *before* `COPY src/ ./src/`. When you edit `server.js`, Docker reuses the cached `npm ci` layer instead of reinstalling dependencies.
3. **Multi-Stage Build (`AS deps` -> `AS runner`)**: Keeps build caches/dev tools out of the final production image.
4. **Non-Root User (`USER node`)**: If someone exploits a bug in the app, they cannot modify root OS files inside the container.
5. **Exec-Form `CMD ["node", "src/server.js"]`**: Runs Node as PID 1 so `docker stop` sends `SIGTERM` straight to `app/src/server.js` for graceful shutdown.
6. **`HEALTHCHECK`**: Lets Docker & Compose (`condition: service_healthy`) know when the HTTP server is actually ready to accept traffic.

---

## 5. Real-Life Scenario: Debugging & Shipping a Multi-Container Stack

**The Situation:**
A new developer joins the team, clones the repo, and says: *"I don't have PostgreSQL or Redis installed on my Windows laptop, and my Node version is older than 22. How do I run and debug TaskFlow?"*

### Step 1: Start the entire stack with one command

```bash
docker compose -f docker/compose.yaml up -d --build
```

Notice what happens automatically in [`compose.yaml`](./compose.yaml):
1. `db` (Postgres) and `cache` (Redis) start first.
2. Docker waits until `pg_isready` and `redis-cli ping` report **healthy**.
3. Only then does `api` start, connecting via internal DNS names `db:5432` and `cache:6379`.

### Step 2: Verify the API is alive

```bash
curl http://localhost:3000/health
curl -X POST http://localhost:3000/tasks -H "Content-Type: application/json" -d '{"title":"Verify Docker stack"}'
curl http://localhost:3000/tasks
```

### Step 3: Debug a simulated issue inside the container

Suppose `/health` shows an unexpected `APP_VERSION` or environment variable:

```bash
# 1. Check live logs
docker compose -f docker/compose.yaml logs -f api

# 2. Inspect environment variables inside the running container
docker exec -it taskflow-api env

# 3. Check container health status
docker inspect --format='{{.State.Health.Status}}' taskflow-api
```

### Step 4: Clean shutdown without losing database data

```bash
# Stops containers & cleans network, but preserves `pgdata` volume
docker compose -f docker/compose.yaml down
```

---

## 6. Related Files in This Folder

- [`Dockerfile`](./Dockerfile) — Production multi-stage build (non-root user + healthcheck).
- [`Dockerfile.dev`](./Dockerfile.dev) — Development image using `node --watch`.
- [`compose.yaml`](./compose.yaml) — Multi-service orchestration (`api`, `db`, `cache`).
- [`.dockerignore`](./.dockerignore) (and [`../app/.dockerignore`](../app/.dockerignore)) — Excludes secrets, `.git`, and `node_modules` from build context.
- [`../app/.env.example`](../app/.env.example) — Environment variable template used with `docker compose --env-file app/.env.example -f docker/compose.yaml up`.
- [`../COMMANDS_GUIDE.md`](../COMMANDS_GUIDE.md#part-1-docker-commands) — Readable handbook explaining every Docker and Docker Compose command and flag.
- [`../k8s/README.md`](../k8s/README.md) — Next step: when and why to graduate from Docker Compose to Kubernetes.
- [`../README.md`](../README.md) — Back to the master DevOps learning roadmap.
