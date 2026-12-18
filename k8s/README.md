# Kubernetes (K8s) Mastery Guide — What, Why & When to Use It

If **Docker** answers *"How do I package my app so it runs identically everywhere?"*, **Kubernetes (often shortened to K8s)** answers *"How do I run, scale, heal, and update dozens of containers across multiple servers with zero downtime?"*

---

## 1. Why Does Kubernetes Exist? (The Problem It Solves)

Imagine you containerized **TaskFlow API** with [`docker/Dockerfile`](../docker/Dockerfile) and deployed it to one virtual machine using [`docker/compose.yaml`](../docker/compose.yaml). At first, everything is great. Then real production life hits:

1. **Single Point of Failure:** That one server's hardware dies at 3:00 AM. Your entire app goes offline until a human spins up a new server.
2. **Deploy Downtime:** Running `docker compose up -d` stops the old container before starting the new one—users see `502 Bad Gateway` errors during every release.
3. **Traffic Spikes:** Suddenly 10x more users hit `/tasks`. One container on one machine runs out of CPU/RAM, and you have to manually provision more servers and configure a load balancer.
4. **Silent Crashes:** A bug causes the Node process to hang (still running, but not responding to `/health`). Docker alone doesn't replace it across other healthy servers.

**Kubernetes solves all of these automatically** by turning a pool of machines (a **Cluster**) into one unified platform where you declare your **desired state** (*"Keep 3 healthy copies of `taskflow-api` running at all times"*), and Kubernetes continuously works to make reality match your YAML.

---

## 2. When to Use Kubernetes — And When NOT to Use It

> **Golden Engineering Rule:** Kubernetes adds real operational complexity. Use it when you actually need what it gives you—not just because it's famous!

| Tool / Platform | Best For | Avoid When |
| :--- | :--- | :--- |
| **`docker run`** | Quick single-container scripts, local tests, CI smoke checks (`ci.yml`) | You have multiple connected services (API + DB) |
| **`docker compose`** | Local development (`docker/compose.yaml`), small single-server apps, MVPs, internal tools | You need multi-server high availability, zero-downtime auto-scaling, or strict team isolation |
| **Managed PaaS** *(Cloud Run, Fly.io, Render, Railway)* | Small-to-medium startups that want auto-scaling & HTTPS without managing servers | You have complex custom networking, strict cloud-portability rules, or dozens of microservices |
| **Kubernetes (K8s)** | **Use when:** You run multiple microservices, need zero-downtime rolling updates + instant rollbacks, automatic horizontal scaling, high availability across multiple nodes/zones, or multi-team platform governance | **Skip when:** You are a 1–3 person team launching an early MVP on 1 server—start with Docker + Compose or a managed PaaS, then adopt K8s when scale demands it |

---

## 3. Core Kubernetes Architecture & Concepts (Mental Model)

A Kubernetes cluster has two parts: a **Control Plane** (the brain that schedules work and watches health) and **Worker Nodes** (the servers that actually run your containers).

```text
                        +----------------------------------+
                        |     KUBERNETES CONTROL PLANE     |
                        |  (API Server, Scheduler, State)  |
                        +----------------+-----------------+
                                         |
            +----------------------------+----------------------------+
            v                                                         v
+------------------------+                                +------------------------+
|     Worker Node 1      |                                |     Worker Node 2      |
|  +------------------+  |                                |  +------------------+  |
|  | Pod: taskflow-1  |  |  <-- Service load-balances --> |  | Pod: taskflow-2  |  |
|  +------------------+  |      traffic across Pods       |  +------------------+  |
|  +------------------+  |                                |                        |
|  | Pod: taskflow-3  |  |                                |                        |
|  +------------------+  |                                |                        |
+------------------------+                                +------------------------+
```

### The 6 Building Blocks Used in `k8s/`

| Object | What It Is | Our File |
| :--- | :--- | :--- |
| **Namespace** | A virtual folder separating apps or environments (`dev`, `staging`, `taskflow`) inside one cluster. | [`namespace.yaml`](./namespace.yaml) |
| **Pod** | The smallest deployable unit—wraps one (or tightly coupled) container(s), shares an IP and storage. | *(Created by Deployment)* |
| **Deployment** | Declares how many Pod copies (`replicas: 3`) to keep alive, how to roll out updates with zero downtime, and how to roll back. | [`deployment.yaml`](./deployment.yaml) |
| **Service** | Gives ephemeral Pods a permanent DNS name & virtual IP, load-balancing traffic only to Pods passing `readinessProbe`. | [`service.yaml`](./service.yaml) |
| **ConfigMap & Secret** | Separates non-secret settings (`PORT`, `NODE_ENV`) and sensitive credentials (`DATABASE_URL`) from your Docker image. | [`configmap.yaml`](./configmap.yaml) & [`secret.yaml`](./secret.yaml) |
| **HorizontalPodAutoscaler (HPA)** | Watches CPU/memory metrics and automatically scales Pods up (e.g., 2 -> 6) during traffic spikes and back down at night. | [`hpa.yaml`](./hpa.yaml) |

---

## 4. Docker Compose vs. Kubernetes Side-by-Side

Already understand [`docker/compose.yaml`](../docker/compose.yaml)? You already understand most of Kubernetes!

| Concept | In Docker Compose (`docker/compose.yaml`) | In Kubernetes (`k8s/`) |
| :--- | :--- | :--- |
| **App Definition** | `services.api` | `Deployment` ([`deployment.yaml`](./deployment.yaml)) |
| **Networking & DNS** | `networks: taskflow-net` (call `db:5432`) | `Service` ([`service.yaml`](./service.yaml)) |
| **Plain Env Config** | `environment:` | `ConfigMap` ([`configmap.yaml`](./configmap.yaml)) |
| **Sensitive Passwords** | `.env` file / `secrets:` | `Secret` ([`secret.yaml`](./secret.yaml)) |
| **Health Checking** | `healthcheck:` | `readinessProbe` + `livenessProbe` (in [`deployment.yaml`](./deployment.yaml)) |
| **Scaling** | Manual `--scale` on one host | `replicas: 3` + `HorizontalPodAutoscaler` ([`hpa.yaml`](./hpa.yaml)) |

---

## 5. Essential `kubectl` Commands

`kubectl` ("kube-control") is the CLI used to talk to the Kubernetes API Server.

> For full narrative explanations of every `kubectl` command and flag, see **[Part 4 of `COMMANDS_GUIDE.md`](../COMMANDS_GUIDE.md#part-4-kubernetes-kubectl-commands)**.

| Command | What it does | Example |
| :--- | :--- | :--- |
| `kubectl cluster-info` | Confirms connection to the cluster | `kubectl cluster-info` |
| `kubectl apply -f <path>` | Creates or updates resources from YAML | `kubectl apply -f k8s/` |
| `kubectl get pods -n taskflow` | Lists Pods and their status (`Running`, `CrashLoopBackOff`) | `kubectl get pods -n taskflow -w` (`-w` watches live) |
| `kubectl get all -n taskflow` | Lists Deployments, Pods, Services, and ReplicaSets | `kubectl get all -n taskflow` |
| `kubectl describe pod <name> -n taskflow` | Shows Events & exact failure reasons (pull errors, failed probes) | `kubectl describe pod taskflow-api-xxx -n taskflow` |
| `kubectl logs -f <pod> -n taskflow` | Streams stdout/stderr logs from a Pod | `kubectl logs -f deployment/taskflow-api -n taskflow` |
| `kubectl exec -it <pod> -n taskflow -- sh` | Opens an interactive shell inside a running Pod | `kubectl exec -it taskflow-api-xxx -n taskflow -- sh` |
| `kubectl port-forward svc/taskflow-api 8080:80 -n taskflow` | Temporarily tunnels local port `8080` to the cluster Service | `curl http://localhost:8080/health` |
| `kubectl scale deployment/taskflow-api --replicas=5 -n taskflow` | Manually scales Pods up or down | `kubectl scale deployment/taskflow-api --replicas=5 -n taskflow` |
| `kubectl rollout status deployment/taskflow-api -n taskflow` | Watches a rolling update until all Pods are healthy | `kubectl rollout status deployment/taskflow-api -n taskflow` |
| `kubectl rollout undo deployment/taskflow-api -n taskflow` | **Instant rollback** to the previous working version | `kubectl rollout undo deployment/taskflow-api -n taskflow` |
| `kubectl delete -f k8s/` | Deletes all resources defined in `k8s/` | `kubectl delete -f k8s/` |

---

## 6. Real-Life Scenario: Zero-Downtime Rollout & Instant Rollback

**The Situation:**
You have built `taskflow-api:1.0.0` (and later `1.1.0`) and want to deploy it to a local Kubernetes cluster (using **Docker Desktop Kubernetes**, **Minikube**, or **Kind**) with high availability, then survive a broken release.

### Step 1: Build the image & deploy the manifests

```bash
# 1. Build the Docker image (if using Minikube, run `eval $(minikube docker-env)` or `minikube image load` first)
docker build -f docker/Dockerfile -t taskflow-api:1.0.0 ./app

# 2. Create namespace first, then apply all manifests
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/

# 3. Watch Pods spin up until 3/3 are Running and Ready
kubectl get pods -n taskflow -w
```

### Step 2: Test the load-balanced Service

```bash
# Option A: Forward port 8080 on your laptop to port 80 on the Service
kubectl port-forward svc/taskflow-api 8080:80 -n taskflow

# In another terminal:
curl http://localhost:8080/health
curl http://localhost:8080/tasks
```

*(If running on local Docker Desktop/Minikube NodePort, `http://localhost:30080/health` also works directly via [`service.yaml`](./service.yaml).)*

### Step 3: Simulate a Pod crash (Self-Healing in action!)

```bash
# Pick any Pod name from `kubectl get pods -n taskflow` and delete it:
kubectl delete pod <pod-name> -n taskflow

# Immediately check pods again—Kubernetes creates a replacement within seconds!
kubectl get pods -n taskflow
```

### Step 4: Ship `v1.1.0` with Zero Downtime — and Roll Back if Broken

```bash
# Update the Deployment image to v1.1.0
kubectl set image deployment/taskflow-api taskflow-api=taskflow-api:1.1.0 -n taskflow

# Watch the RollingUpdate (`maxUnavailable: 0` keeps all traffic served!)
kubectl rollout status deployment/taskflow-api -n taskflow
```

Suppose `v1.1.0` fails its `readinessProbe` (`/health` returns `500`):
1. Kubernetes **automatically pauses the rollout** and refuses to route user traffic to the broken `v1.1.0` Pod—your existing `v1.0.0` Pods keep serving 100% of users!
2. Inspect why the new Pod failed:
   ```bash
   kubectl describe pod <new-pod-name> -n taskflow
   kubectl logs <new-pod-name> -n taskflow
   ```
3. Undo the bad deploy in one command:
   ```bash
   kubectl rollout undo deployment/taskflow-api -n taskflow
   ```

---

## 7. Related Files

- [`namespace.yaml`](./namespace.yaml) — Isolates `taskflow` resources.
- [`configmap.yaml`](./configmap.yaml) — Non-sensitive runtime configuration (`NODE_ENV`, `PORT`, `APP_VERSION`).
- [`secret.yaml`](./secret.yaml) — Learning template for sensitive connection strings.
- [`deployment.yaml`](./deployment.yaml) — 3-replica Deployment with rolling updates, resource limits, and health probes.
- [`service.yaml`](./service.yaml) — Load-balancing `NodePort` Service targeting `taskflow-api` Pods.
- [`hpa.yaml`](./hpa.yaml) — `HorizontalPodAutoscaler` scaling from 2 to 6 Pods on CPU load.
- [`../COMMANDS_GUIDE.md`](../COMMANDS_GUIDE.md#part-4-kubernetes-kubectl-commands) — Readable handbook explaining every `kubectl` command and flag.
- [`../docker/README.md`](../docker/README.md) — Learn Docker & Compose before moving to Kubernetes.
- [`../README.md`](../README.md) — Back to the master DevOps learning roadmap.
