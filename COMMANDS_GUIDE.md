# Complete Reading Guide to Docker, Docker Compose, GitHub & Kubernetes Commands

This guide is written to be **read like a handbook**, not skimmed like a dry cheat sheet. Each command below is explained in plain English: **what it does**, **when you reach for it in real work**, **what its flags mean**, and **how to use it with this repository**.

> **How to use this guide alongside the repo:**
> If you want the big-picture roadmap first, start at [`README.md`](./README.md). Come back to this file whenever you want to deeply understand a specific `docker`, `docker compose`, `git`, `gh` (GitHub CLI), or `kubectl` (Kubernetes) command.

---

## Table of Contents

- [Part 1: Docker Commands](#part-1-docker-commands)
  - [1.1 Checking Your Docker Setup](#11-checking-your-docker-setup)
  - [1.2 Building & Managing Images](#12-building--managing-images)
  - [1.3 Running & Controlling Containers](#13-running--controlling-containers)
  - [1.4 Inspecting & Debugging Running Containers](#14-inspecting--debugging-running-containers)
  - [1.5 Volumes & Networks](#15-volumes--networks)
  - [1.6 Cleaning Up Disk Space](#16-cleaning-up-disk-space)
- [Part 2: Docker Compose Commands](#part-2-docker-compose-commands)
  - [2.1 Understanding `-f` and `--env-file`](#21-understanding--f-and---env-file)
  - [2.2 Starting, Stopping & Restarting the Stack](#22-starting-stopping--restarting-the-stack)
  - [2.3 Inspecting Services & Reading Logs](#23-inspecting-services--reading-logs)
  - [2.4 Running Commands Inside Services](#24-running-commands-inside-services)
  - [2.5 Building, Pulling & Validating Configuration](#25-building-pulling--validating-configuration)
- [Part 3: Git & GitHub Commands](#part-3-git--github-commands)
  - [3.1 Git vs. GitHub (Quick Distinction)](#31-git-vs-github-quick-distinction)
  - [3.2 Syncing Your Code With GitHub (`git` Remote & Branching)](#32-syncing-your-code-with-github-git-remote--branching)
  - [3.3 Daily Local Git Commands You Use With GitHub](#33-daily-local-git-commands-you-use-with-github)
  - [3.4 Logging Into GitHub CLI (`gh`)](#34-logging-into-github-cli-gh)
  - [3.5 Working With Repositories & Issues (`gh repo` & `gh issue`)](#35-working-with-repositories--issues-gh-repo--gh-issue)
  - [3.6 Pull Requests From Your Terminal (`gh pr`)](#36-pull-requests-from-your-terminal-gh-pr)
  - [3.7 Monitoring & Triggering CI/CD Pipelines (`gh workflow` & `gh run`)](#37-monitoring--triggering-cicd-pipelines-gh-workflow--gh-run)
  - [3.8 Releases & Secrets (`gh release` & `gh secret`)](#38-releases--secrets-gh-release--gh-secret)
- [Part 4: Kubernetes (`kubectl`) Commands](#part-4-kubernetes-kubectl-commands)
  - [4.1 Checking Cluster & Context](#41-checking-cluster--context)
  - [4.2 Deploying & Updating Manifests (`apply` & `delete`)](#42-deploying--updating-manifests-apply--delete)
  - [4.3 Inspecting & Debugging Pods (`get`, `describe`, `logs`, `exec`)](#43-inspecting--debugging-pods-get-describe-logs-exec)
  - [4.4 Connecting Locally & Scaling (`port-forward`, `scale`)](#44-connecting-locally--scaling-port-forward-scale)
  - [4.5 Zero-Downtime Rollouts & Rollbacks (`rollout`)](#45-zero-downtime-rollouts--rollbacks-rollout)

---

# Part 1: Docker Commands

Docker separates **images** (frozen, read-only blueprints built from a `Dockerfile`) from **containers** (live running processes created from an image). Almost every Docker command operates on one of five objects: images, containers, volumes, networks, or the Docker system itself.

---

## 1.1 Checking Your Docker Setup

### `docker --version` and `docker info`
Before building anything, you confirm that Docker is installed and that the background Docker Engine (daemon) is actually running. On Windows and macOS, if Docker Desktop isn't open, `docker --version` still prints a number, while `docker info` warns you that it cannot connect to the daemon.

```bash
docker --version
docker info
```

`docker info` also shows useful diagnostics such as how many containers are running, where images are stored, and which architecture (`x86_64` or `arm64`) you are building on.

---

## 1.2 Building & Managing Images

### `docker build`
`docker build` reads a `Dockerfile` line by line and creates a reusable image on your machine. You give it a **name and tag** using `-t` (for example `taskflow-api:1.0.0`), specify a non-default Dockerfile path with `-f`, and finish with the **build context** directory (`./app`)—the folder Docker is allowed to copy files from.

```bash
docker build -f docker/Dockerfile -t taskflow-api:1.0.0 ./app
```

If you need a clean rebuild without reusing any cached layers—for instance, when debugging a dependency issue—add `--no-cache`:

```bash
docker build --no-cache -f docker/Dockerfile -t taskflow-api:1.0.0 ./app
```

To build the hot-reload development image instead of production, point `-f` at [`docker/Dockerfile.dev`](./docker/Dockerfile.dev):

```bash
docker build -f docker/Dockerfile.dev -t taskflow-api:dev ./app
```

---

### `docker images`
Lists all Docker images currently stored on your machine, showing each image's repository name, tag, unique ID, creation date, and total disk size. Use this to confirm your multi-stage production image is small or to find an image tag before running or deleting it.

```bash
docker images
```

---

### `docker history`
Shows every layer inside an image and how many megabytes each `Dockerfile` instruction added. When an image feels unexpectedly huge, `docker history` immediately reveals which `RUN` or `COPY` step bloated it.

```bash
docker history taskflow-api:1.0.0
```

---

### `docker tag`
Creates a new alias (tag) pointing to an existing image without rebuilding anything. This is essential right before pushing a local image to a cloud registry like Docker Hub or GitHub Container Registry (`ghcr.io`), because the tag name tells Docker *where* to upload the image.

```bash
docker tag taskflow-api:1.0.0 ghcr.io/your-username/taskflow-api:1.0.0
```

---

### `docker login`, `docker push`, and `docker pull`
These three commands move images between your computer and a remote container registry:

- **`docker login`** authenticates your machine against a registry (defaulting to Docker Hub if no URL is given).
- **`docker push`** uploads a tagged image from your laptop to the registry so teammates or servers can download it.
- **`docker pull`** downloads an image from a registry onto your machine without running it yet.

```bash
docker login ghcr.io -u your-username
docker push ghcr.io/your-username/taskflow-api:1.0.0
docker pull postgres:16-alpine
```

---

### `docker rmi`
Deletes an image ("remove image") from your local disk to free up space. Docker refuses to delete an image if a stopped or running container still uses it; remove that container first with `docker rm`, or pass `-f` only when you mean to force removal.

```bash
docker rmi taskflow-api:1.0.0
```

---

## 1.3 Running & Controlling Containers

### `docker run`
`docker run` is the most important command in Docker: it creates a brand-new container from an image and starts it immediately. In real projects you almost always combine several flags with it:

- **`-d` (detached)**: Runs the container in the background and gives your terminal back, instead of locking your terminal to the server logs.
- **`-p 3000:3000` (publish port)**: Maps `HOST_PORT:CONTAINER_PORT`. Without `-p`, the app inside the container is unreachable from your browser or `curl`.
- **`--name taskflow`**: Gives the container a memorable human name instead of a random name like `quirky_turing`.
- **`-e KEY=VALUE`**: Injects an environment variable at startup so the same image works in dev, staging, or production.
- **`--env-file app/.env`**: Loads all variables from a `.env` file cleanly without typing them on the command line.
- **`--rm`**: Automatically deletes the container as soon as it stops—great for quick tests so stopped containers don't pile up.
- **`-v host_path:container_path`**: Mounts a folder or named volume into the container so data survives or code edits appear live.

```bash
# Start TaskFlow in the background on port 3000
docker run -d --name taskflow -p 3000:3000 -e APP_VERSION=1.0.0 taskflow-api:1.0.0

# Quick disposable test run (auto-deleted when you press Ctrl+C)
docker run --rm -p 3000:3000 --env-file app/.env.example taskflow-api:1.0.0
```

---

### `docker ps`
Lists containers. By default, `docker ps` shows **only currently running containers**. When a container crashes two seconds after starting, `docker ps` looks empty—that is when you add `-a` (`--all`) to see stopped and crashed containers along with their exit codes.

```bash
docker ps       # Running containers only
docker ps -a    # All containers (running + exited)
```

---

### `docker stop`, `docker start`, and `docker restart`
Controls the lifecycle of an existing container without deleting it:

- **`docker stop`** sends `SIGTERM` (a polite request to shut down gracefully, finish open HTTP requests, and exit). If the app ignores `SIGTERM` for 10 seconds, Docker sends `SIGKILL`.
- **`docker start`** boots an existing stopped container back up with its previous data and config intact.
- **`docker restart`** stops and starts the container in one step (handy after changing something external).

```bash
docker stop taskflow
docker start taskflow
docker restart taskflow
```

---

### `docker rm`
Permanently deletes a stopped container. Deleting a container does **not** delete the image it was built from—you can always `docker run` a fresh container from the same image. Add `-f` to stop and remove a running container in one command.

```bash
docker rm taskflow      # Remove a stopped container
docker rm -f taskflow   # Force-stop and remove a running container
```

---

## 1.4 Inspecting & Debugging Running Containers

### `docker logs`
Shows everything the app printed to `stdout` and `stderr` (such as `console.log` in [`app/src/server.js`](./app/src/server.js)). Use `-f` (`--follow`) to stream new log lines live like `tail -f`, and `--tail 50` to avoid dumping thousands of old lines.

```bash
docker logs taskflow
docker logs -f --tail 50 taskflow
```

---

### `docker exec`
Runs a command **inside an already-running container**. Its most famous use is `-it` (`-i` interactive stdin + `-t` terminal UI) with `sh` or `bash`, which drops you straight into a shell inside the container so you can inspect files, check environment variables, or test connectivity.

```bash
docker exec -it taskflow sh    # Open a shell inside Alpine container
docker exec taskflow env       # Print environment variables without entering shell
```

---

### `docker inspect`
Outputs a detailed JSON document describing everything Docker knows about a container or image: its IP address, mounted volumes, environment variables, port bindings, and `HEALTHCHECK` status. You can combine it with `--format` to extract a single field.

```bash
docker inspect taskflow
docker inspect --format='{{.State.Health.Status}}' taskflow
```

---

### `docker stats`
Displays a live dashboard (like Task Manager or `top`) showing CPU %, memory usage, and network/disk I/O for every running container. Reach for this whenever a container feels slow or crashes with out-of-memory (`Exit Code 137`).

```bash
docker stats
```

---

### `docker cp`
Copies files or folders between your local computer and a container (in either direction), even if the container is stopped. Helpful when pulling a debug dump or log file out of a container for analysis.

```bash
docker cp taskflow:/app/package.json ./copied-package.json
```

---

## 1.5 Volumes & Networks

Containers are disposable by design—when a container is removed, anything saved inside its writable layer disappears. **Volumes** solve data persistence, and **Networks** allow containers to talk to each other privately by name.

### `docker volume` commands
- **`docker volume ls`** lists all named volumes managed by Docker.
- **`docker volume create <name>`** creates a persistent storage volume before starting a database container.
- **`docker volume inspect <name>`** shows where Docker stores that volume on disk and its metadata.
- **`docker volume rm <name>`** permanently deletes an unused volume (and all data inside it).

```bash
docker volume create my-pgdata
docker volume ls
docker volume inspect my-pgdata
docker volume rm my-pgdata
```

---

### `docker network` commands
- **`docker network ls`** lists all Docker networks (`bridge`, `host`, `none`, plus custom networks like `taskflow-net`).
- **`docker network create <name>`** creates a custom bridge network. Containers on the same custom network can reach each other by container/service name (for example, `api` reaching `db:5432`) via Docker's built-in DNS.
- **`docker network inspect <name>`** lists every container attached to that network and its internal IP address.
- **`docker network rm <name>`** deletes an unused custom network.

```bash
docker network create taskflow-net
docker network ls
docker network inspect taskflow-net
docker network rm taskflow-net
```

---

## 1.6 Cleaning Up Disk Space

### `docker system df` and `docker system prune`
Over weeks of building images and testing containers, dangling image layers and stopped containers quietly eat gigabytes of disk space.

- **`docker system df`** gives a disk-usage summary (like `df -h` on Linux) broken down by images, containers, volumes, and build cache.
- **`docker system prune`** cleans up stopped containers, unused networks, and dangling (untagged) images. Adding `-a` also removes *all* images not currently used by any container, and `--volumes` removes unused volumes (use `--volumes` carefully!).

```bash
docker system df
docker system prune
docker builder prune    # Clears only cached build layers
```

---

# Part 2: Docker Compose Commands

While `docker` commands manage **one container at a time**, `docker compose` reads [`docker/compose.yaml`](./docker/compose.yaml) and manages an **entire multi-service application** (`api` + `db` + `cache`) as a single coordinated unit.

> **Modern Compose note:** Always use `docker compose` (with a space—Compose v2, built into Docker CLI) rather than the legacy `docker-compose` (with a hyphen).

---

## 2.1 Understanding `-f` and `--env-file`

By default, Docker Compose looks for `compose.yaml` in your *current* folder. Because our Compose file lives inside [`docker/compose.yaml`](./docker/compose.yaml), you pass `-f docker/compose.yaml` when running from the repository root. If you also want Compose to load custom variables from [`app/.env.example`](./app/.env.example) (or your own `app/.env`), pass `--env-file`:

```bash
docker compose --env-file app/.env.example -f docker/compose.yaml up -d --build
```

*(Tip: If you `cd docker` first, you can omit `-f docker/compose.yaml` because `compose.yaml` is right there in the current folder.)*

---

## 2.2 Starting, Stopping & Restarting the Stack

### `docker compose up`
Creates the shared network (`taskflow-net`), creates persistent volumes (`pgdata`), builds any services that specify `build:`, pulls pre-built images (`postgres`, `redis`), and starts every service in the right dependency order (`depends_on` waits for `db` and `cache` to pass their healthchecks before starting `api`).

- Add **`-d`** to run everything in the background.
- Add **`--build`** whenever you edited source code or [`docker/Dockerfile`](./docker/Dockerfile) so Compose rebuilds the `api` image instead of reusing an old one.

```bash
docker compose -f docker/compose.yaml up -d --build
```

---

### `docker compose down`
The clean teardown counterpart to `up`. It stops and removes all containers and removes the Compose network (`taskflow-net`), **while safely keeping your named database volume (`pgdata`)** so your database records are still there tomorrow.

If you *want* a completely blank slate (wiping the database too), add **`-v`** (`--volumes`):

```bash
docker compose -f docker/compose.yaml down       # Safe teardown (keeps database data)
docker compose -f docker/compose.yaml down -v    # Full wipe (deletes volumes too!)
```

---

### `docker compose stop`, `start`, and `restart`
Unlike `down`, `docker compose stop` halts the containers **without deleting them or their network**, making `docker compose start` instant afterward. `docker compose restart` restarts one or all services—useful when testing how an app recovers or after updating a mounted config file.

```bash
docker compose -f docker/compose.yaml stop
docker compose -f docker/compose.yaml start
docker compose -f docker/compose.yaml restart api
```

---

## 2.3 Inspecting Services & Reading Logs

### `docker compose ps`
Shows all services defined in `compose.yaml`, their current state (`running`, `exited`), healthcheck status (`healthy`, `starting`, `unhealthy`), and published ports. This is your first check after running `up -d`.

```bash
docker compose -f docker/compose.yaml ps
```

---

### `docker compose logs`
Aggregates and color-codes logs from all services in one stream, or filters to just the service you care about (`api`, `db`, or `cache`). Using `-f` follows live output, and `--tail 100` limits history to the last 100 lines.

```bash
docker compose -f docker/compose.yaml logs -f           # All services
docker compose -f docker/compose.yaml logs -f --tail 50 api
```

---

### `docker compose top`
Lists the OS processes running inside every service container in your Compose stack—helpful for confirming what process IDs are active without shelling into each container individually.

```bash
docker compose -f docker/compose.yaml top
```

---

## 2.4 Running Commands Inside Services

### `docker compose exec`
Runs a command inside an **already-running** service container (using the service name from `compose.yaml`—like `api` or `db`—rather than a container ID). For example, opening a PostgreSQL prompt or checking Node's environment inside `api`:

```bash
docker compose -f docker/compose.yaml exec api sh
docker compose -f docker/compose.yaml exec db psql -U taskflow -d taskflow
```

---

### `docker compose run`
Starts a **fresh, temporary container** for a service to run a one-off task (like running tests or database migrations) and exits when finished. Always add `--rm` so temporary containers don't accumulate. Unlike `exec`, `run` works even if the service isn't currently running.

```bash
docker compose -f docker/compose.yaml run --rm api npm test
```

---

## 2.5 Building, Pulling & Validating Configuration

### `docker compose build` and `docker compose pull`
- **`docker compose build`** builds (or rebuilds) images for services that have a `build:` section (like `api`) without starting them yet.
- **`docker compose pull`** downloads newer versions of pre-built images (like `postgres:16-alpine` or `redis:7-alpine`).

```bash
docker compose -f docker/compose.yaml build
docker compose -f docker/compose.yaml pull
```

---

### `docker compose config`
Validates your `compose.yaml` syntax and prints the **final resolved YAML** after substituting all `${VARIABLE:-default}` environment variables. Whenever you aren't sure what value `DATABASE_URL` or `NODE_ENV` actually evaluated to, `docker compose config` tells you the exact truth before you launch anything.

```bash
docker compose -f docker/compose.yaml config
```

---

# Part 3: Git & GitHub Commands

## 3.1 Git vs. GitHub (Quick Distinction)

Beginners often mix these two up, so it helps to separate them cleanly:

- **Git** is the version control tool installed on your computer. It tracks commits, branches, merges, and history locally inside `.git/`.
- **GitHub** is the cloud platform where teams host shared Git repositories, review **Pull Requests**, track **Issues**, run **GitHub Actions** CI/CD pipelines, and publish **Releases** and container images (`ghcr.io`).
- **`gh` (GitHub CLI)** is GitHub's official terminal tool. While `git` moves commits back and forth, `gh` lets you create Pull Requests, inspect failed CI logs, trigger workflows, and set repository secrets right from your terminal without clicking around the browser.

*(For a deep dive into Git's 4-zone mental model, stashing, rebasing, and merge conflict resolution, also read [`git/README.md`](./git/README.md).)*

---

## 3.2 Syncing Your Code With GitHub (`git` Remote & Branching)

### `git clone`
Downloads a complete repository from GitHub onto your machine, including its commit history, branches, and automatically configures the remote alias named `origin` pointing back to GitHub.

```bash
git clone https://github.com/your-username/devops.git
```

---

### `git remote -v` and `git remote add`
Shows or registers the GitHub URLs linked to your local repository. Usually `origin` is your main GitHub repo. If you forked someone else's repo, teams commonly add a second remote called `upstream` pointing to the original project so they can pull updates from it.

```bash
git remote -v
git remote add origin https://github.com/your-username/devops.git
git remote add upstream https://github.com/original-owner/devops.git
```

---

### `git fetch`
Contacts GitHub and downloads the latest branch pointers and commits **without touching any files in your working directory**. Use `git fetch --prune` when you want to see what teammates pushed (and remove deleted remote branches) before deciding whether to merge or rebase.

```bash
git fetch origin --prune
```

---

### `git pull`
A shortcut that runs `git fetch` followed immediately by `git merge` (bringing remote commits into your current local branch). Adding `--rebase` replays any local unpushed commits cleanly on top of the GitHub branch instead of creating an extra merge commit.

```bash
git pull origin main
git pull --rebase origin main
```

---

### `git push`
Uploads your local committed snapshots to GitHub—which is also the action that triggers CI workflows like [`.github/workflows/ci.yml`](./.github/workflows/ci.yml). The first time you push a brand-new branch, add `-u` (`--set-upstream`) so future `git push` and `git pull` commands remember which remote branch to target.

```bash
git push -u origin feat/task-priority
git push origin v1.0.0    # Push a specific release tag (triggers cd.yml!)
```

---

## 3.3 Daily Local Git Commands You Use With GitHub

Before anything reaches GitHub, you prepare clean commits locally:

- **`git status`** tells you which branch you are on and which files are modified, staged, or untracked.
- **`git switch -c <branch>`** creates a new feature or bugfix branch and switches onto it so `main` stays clean.
- **`git diff`** shows exact line-by-line edits before staging (`git diff --staged` shows what's already staged).
- **`git add <file>`** (or `git add -p` to stage chunk-by-chunk) moves chosen changes into the Staging Area.
- **`git commit -m "type(scope): message"`** records a permanent local snapshot following [`git/commit-conventions.md`](./git/commit-conventions.md).
- **`git log --oneline --graph --all`** draws a clean tree of branches and commits.
- **`git merge <branch>`** vs **`git rebase <branch>`**: `merge` combines two branches preserving full branch history; `rebase` replays your private branch commits onto the latest `main` for a linear history.
- **`git stash`** temporarily shelves unfinished work so you can switch branches cleanly, and `git stash pop` brings it back.
- **`git restore <file>`** discards unsaved local edits (`git restore --staged <file>` unstages a file).
- **`git reset --soft HEAD~1`** undoes your last *unpushed* commit while keeping edits staged; **`git revert <sha>`** creates a safe inverse commit to undo work already pushed to GitHub.
- **`git reflog`** acts as Git's black-box safety recorder so you can rescue commits even after an accidental `reset --hard`.
- **`git tag -a v1.0.0 -m "..."`** marks a permanent release point in history.

---

## 3.4 Logging Into GitHub CLI (`gh`)

### `gh auth login` and `gh auth status`
Before using any `gh` command, authenticate once in your terminal. `gh auth login` walks you through signing in via your browser (HTTPS or SSH) and stores the token securely in your OS credential manager. `gh auth status` confirms which GitHub account and scopes are currently active.

```bash
gh auth login
gh auth status
```

---

## 3.5 Working With Repositories & Issues (`gh repo` & `gh issue`)

### `gh repo create`, `gh repo clone`, and `gh repo view`
- **`gh repo create`** creates a brand-new repository on GitHub directly from your local folder (and can push your initial code in the same step).
- **`gh repo clone`** clones a repo using short `owner/repo` syntax without typing full `https://github.com/...` URLs.
- **`gh repo view --web`** opens the repository's GitHub page straight in your default browser.

```bash
gh repo create my-devops-lab --public --source=. --remote=origin --push
gh repo clone owner/devops
gh repo view --web
```

---

### `gh issue list`, `gh issue create`, and `gh issue close`
Issues track bugs and tasks on GitHub. Viewing or filing them from the terminal keeps you in flow while coding:

- **`gh issue list`** lists open issues assigned to you or the team.
- **`gh issue create`** opens a new bug report or feature ticket from the command line.
- **`gh issue close <number>`** closes an issue (though linking `Closes #12` in a PR description closes it automatically on merge!).

```bash
gh issue list
gh issue create --title "Add rate limiting to POST /tasks" --body "Protect API from spam"
gh issue close 12
```

---

## 3.6 Pull Requests From Your Terminal (`gh pr`)

In professional teams, nobody pushes straight to `main`—changes go through **Pull Requests (PRs)** so teammates and CI pipelines can review them first.

### `gh pr create`
Opens a Pull Request on GitHub for the branch you just pushed. Passing `--fill` automatically reuses your commit title and body, or `--web` opens the GitHub PR form in your browser.

```bash
gh pr create --base main --title "feat(api): add task filter" --body "Closes #12"
gh pr create --fill
```

---

### `gh pr list`, `gh pr status`, and `gh pr checkout`
- **`gh pr list`** shows all open PRs in the repository.
- **`gh pr status`** shows PRs created by you, assigned to you for review, and their CI pass/fail status.
- **`gh pr checkout <number>`** checks out a teammate's PR branch locally so you can run `npm test` and test their code on your machine.

```bash
gh pr list
gh pr status
gh pr checkout 15
```

---

### `gh pr diff` and `gh pr checks`
- **`gh pr diff <number>`** prints the code changes of a PR right in your terminal.
- **`gh pr checks <number>`** watches or displays whether [`ci.yml`](./.github/workflows/ci.yml) passed or failed on that PR.

```bash
gh pr diff 15
gh pr checks 15 --watch
```

---

### `gh pr merge`
Merges an approved, CI-green Pull Request into `main` using your chosen merge strategy (`--merge`, `--squash` to combine commits into one clean commit, or `--rebase`), and `--delete-branch` cleans up the remote feature branch automatically.

```bash
gh pr merge 15 --squash --delete-branch
```

---

## 3.7 Monitoring & Triggering CI/CD Pipelines (`gh workflow` & `gh run`)

These commands connect directly to the workflows in [`.github/workflows/`](./.github/workflows/).

### `gh workflow list`, `gh workflow view`, and `gh workflow run`
- **`gh workflow list`** shows every workflow file (such as `CI - Test & Docker Verify` and `CD - Build, Push & Deploy`) and whether it is active.
- **`gh workflow view <file>`** summarizes recent runs for that specific workflow.
- **`gh workflow run <file>`** manually triggers any workflow that supports `workflow_dispatch`—such as triggering [`cd.yml`](./.github/workflows/cd.yml) with `-f deploy_env=staging` or `production`.

```bash
gh workflow list
gh workflow view ci.yml
gh workflow run cd.yml -f deploy_env=staging
```

---

### `gh run list`, `gh run watch`, `gh run view`, and `gh run rerun`
- **`gh run list`** displays recent pipeline executions with status (`completed`, `in_progress`), conclusion (`success`, `failure`), and run IDs.
- **`gh run watch`** streams live step-by-step progress of an active workflow in your terminal until it finishes.
- **`gh run view <run-id> --log-failed`** is your #1 debugging command: when CI turns red, it downloads and prints *only* the log output of the failed step instead of making you scroll through hundreds of passing lines.
- **`gh run rerun <run-id> --failed`** re-runs only the failed jobs in a run (helpful for transient network hiccups).

```bash
gh run list --limit 10
gh run watch
gh run view 123456789 --log-failed
gh run rerun 123456789 --failed
```

---

## 3.8 Releases & Secrets (`gh release` & `gh secret`)

### `gh release create` and `gh release list`
While `git tag` creates a lightweight or annotated version marker in Git history, a **GitHub Release** publishes release notes, changelogs, and downloadable assets on the repository's Releases page—and creating a tag like `v1.0.0` triggers [`cd.yml`](./.github/workflows/cd.yml) to build and publish that versioned Docker image.

```bash
gh release list
gh release create v1.0.0 --generate-notes
```

---

### `gh secret set` and `gh secret list`
CI/CD pipelines never store passwords, SSH keys, or cloud tokens inside YAML files. Instead, you store encrypted **Repository or Environment Secrets** on GitHub, and workflows read them via `${{ secrets.MY_SECRET }}`:

- **`gh secret list`** shows secret names (values are never readable once saved!).
- **`gh secret set <NAME>`** securely uploads a secret from stdin, a prompt, or a file—optionally scoped to a specific environment (`--env production`).

```bash
gh secret list
gh secret set PROD_DEPLOY_KEY < ~/.ssh/id_ed25519 --env production
```

---

# Part 4: Kubernetes (`kubectl`) Commands

Whereas `docker` talks to one machine's container engine, **`kubectl`** talks to the **Kubernetes API Server**—the brain of an entire cluster of machines. Almost every `kubectl` command follows the pattern `kubectl <verb> <resource-type> <name> -n <namespace>`.

*(For why Kubernetes exists and when to choose it vs. Docker Compose, read [`k8s/README.md`](./k8s/README.md) first.)*

---

## 4.1 Checking Cluster & Context

### `kubectl cluster-info` and `kubectl config get-contexts`
Before deploying anything, always verify **which cluster** your terminal is currently pointing to—especially when you have both a local test cluster (like Minikube or Docker Desktop) and a real staging or production cluster configured.

- **`kubectl config get-contexts`** lists all saved clusters and marks the active one with an asterisk (`*`).
- **`kubectl config use-context <name>`** switches your active cluster target safely.
- **`kubectl cluster-info`** checks that the Kubernetes API Server is reachable and healthy.

```bash
kubectl config get-contexts
kubectl config use-context docker-desktop
kubectl cluster-info
```

---

## 4.2 Deploying & Updating Manifests (`apply` & `delete`)

### `kubectl apply -f`
`kubectl apply` is how you hand your desired state YAML files (from [`k8s/`](./k8s/)) to Kubernetes. Because Kubernetes is **declarative**, running `apply` is safe to repeat: if a Deployment doesn't exist yet, Kubernetes creates it; if you edited `replicas: 3` to `replicas: 5` and run `apply` again, Kubernetes updates only what changed.

Passing a folder (`-f k8s/`) applies every YAML file inside that directory; applying [`k8s/namespace.yaml`](./k8s/namespace.yaml) first guarantees the `taskflow` namespace exists before resources inside it are created.

```bash
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/
```

---

### `kubectl delete -f` (and `kubectl delete pod`)
Removes Kubernetes resources cleanly when you are done testing. Deleting a Deployment (`kubectl delete -f k8s/deployment.yaml`) stops and removes all of its Pods permanently. By contrast, deleting a **single Pod** owned by a Deployment (`kubectl delete pod <name> -n taskflow`) demonstrates **self-healing**: the Deployment immediately notices only 2 of 3 desired Pods remain and spins up a replacement.

```bash
kubectl delete pod taskflow-api-6f9c7b8d4-abc12 -n taskflow   # Triggers self-healing
kubectl delete -f k8s/                                     # Tears down the full stack
```

---

## 4.3 Inspecting & Debugging Pods (`get`, `describe`, `logs`, `exec`)

### `kubectl get`
The daily status check command. You ask Kubernetes for a summary table of any resource type—most often `pods`, `deployments`, `services`, `configmaps`, or `all`—inside a namespace (`-n taskflow`). Adding **`-w`** (`--watch`) keeps the output open and prints live status changes as Pods start, pass readiness probes, or terminate. Adding **`-o wide`** shows which Worker Node and internal Pod IP each Pod is running on.

```bash
kubectl get all -n taskflow
kubectl get pods -n taskflow -w
kubectl get pods -n taskflow -o wide
```

---

### `kubectl describe`
When `kubectl get pods` shows a problem state like `Pending`, `ImagePullBackOff`, or `CrashLoopBackOff`, `get` only tells you *what* the status is—**`kubectl describe`** tells you *why*. Its bottom **Events** section prints exact scheduler, image-pull, or failed `readinessProbe`/`livenessProbe` messages.

```bash
kubectl describe pod taskflow-api-6f9c7b8d4-abc12 -n taskflow
```

---

### `kubectl logs`
Just like `docker logs`, `kubectl logs` prints `stdout`/`stderr` from your container inside a Pod. You can target a single Pod or target the whole `deployment/taskflow-api` directly, use `-f` to stream live logs, and pass **`--previous`** (`-p`) if a container crashed and restarted so you can read the logs from *before* it died.

```bash
kubectl logs -f deployment/taskflow-api -n taskflow
kubectl logs taskflow-api-6f9c7b8d4-abc12 -n taskflow --previous
```

---

### `kubectl exec`
Opens an interactive command or shell inside a running Pod's container—the Kubernetes equivalent of `docker exec`. Notice the `--` separator, which tells `kubectl` where `kubectl` flags stop and the container command (`sh` or `env`) begins.

```bash
kubectl exec -it taskflow-api-6f9c7b8d4-abc12 -n taskflow -- sh
kubectl exec deployment/taskflow-api -n taskflow -- env
```

---

## 4.4 Connecting Locally & Scaling (`port-forward`, `scale`)

### `kubectl port-forward`
In production, Services are often `ClusterIP` (private inside the cluster) or sit behind an Ingress controller. During local debugging, **`kubectl port-forward`** opens a temporary secure tunnel directly from a port on your laptop (`8080`) to a Service or Pod port (`80`) inside the cluster—even if no public load balancer exists.

```bash
kubectl port-forward svc/taskflow-api 8080:80 -n taskflow
# Now in another terminal: curl http://localhost:8080/health
```

---

### `kubectl scale`
Immediately overrides how many Pod replicas a Deployment should run—useful for handling a planned traffic burst or shrinking down an environment to save cloud cost. (For automatic scaling based on CPU metrics, see [`k8s/hpa.yaml`](./k8s/hpa.yaml).)

```bash
kubectl scale deployment/taskflow-api --replicas=5 -n taskflow
```

---

## 4.5 Zero-Downtime Rollouts & Rollbacks (`rollout`)

### `kubectl set image`, `kubectl rollout status`, `history`, and `undo`
Whenever CI/CD pushes a new container tag (such as `taskflow-api:1.1.0`), Kubernetes rolls out new Pods gradually according to the `RollingUpdate` strategy in [`k8s/deployment.yaml`](./k8s/deployment.yaml):

- **`kubectl set image`** updates the container image on a running Deployment directly from the CLI (CI/CD pipelines often do this or update the YAML).
- **`kubectl rollout status`** watches the rollout live until all new Pods pass `readinessProbe` and old Pods shut down cleanly.
- **`kubectl rollout history`** lists past revisions of the Deployment so you can see what was deployed previously.
- **`kubectl rollout undo`** instantly reverts a broken release back to the previous working ReplicaSet—no rebuilding required!

```bash
kubectl set image deployment/taskflow-api taskflow-api=taskflow-api:1.1.0 -n taskflow
kubectl rollout status deployment/taskflow-api -n taskflow
kubectl rollout history deployment/taskflow-api -n taskflow
kubectl rollout undo deployment/taskflow-api -n taskflow
```

---

## Where to Go Next

- **Follow the hands-on learning roadmap:** [`README.md`](./README.md)
- **Practice Git workflows & conflict resolution:** [`git/README.md`](./git/README.md)
- **Practice Dockerfiles & multi-container stacks:** [`docker/README.md`](./docker/README.md)
- **Understand the automated CI/CD workflows:** [`cicd/README.md`](./cicd/README.md)
- **Learn Kubernetes architecture, when to use it & manifests:** [`k8s/README.md`](./k8s/README.md)
