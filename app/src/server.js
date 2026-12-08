import http from "node:http";
import { createTaskStore } from "./store.js";

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json",
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) {
        reject(Object.assign(new Error("Payload too large"), { statusCode: 413 }));
      }
    });
    req.on("end", () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(Object.assign(new Error("Invalid JSON body"), { statusCode: 400 }));
      }
    });
    req.on("error", reject);
  });
}

export function createApp(options = {}) {
  const store = createTaskStore(
    options.initialTasks ?? [
      { title: "Learn Git branching & merging", done: true },
      { title: "Containerize app with Docker", done: false },
      { title: "Automate tests in CI/CD", done: false },
    ]
  );

  const appVersion = options.version ?? process.env.APP_VERSION ?? "1.0.0";
  const nodeEnv = options.env ?? process.env.NODE_ENV ?? "development";

  return http.createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", `http://${req.headers.host ?? "localhost"}`);
    const path = url.pathname;

    try {
      // Health check endpoint used by Docker HEALTHCHECK and CI smoke tests
      if (req.method === "GET" && path === "/health") {
        return sendJson(res, 200, {
          status: "ok",
          service: "taskflow-api",
          version: appVersion,
          env: nodeEnv,
          uptimeSeconds: Math.round(process.uptime()),
        });
      }

      if (req.method === "GET" && path === "/tasks") {
        return sendJson(res, 200, { tasks: store.list() });
      }

      if (req.method === "POST" && path === "/tasks") {
        const body = await readJsonBody(req);
        const task = store.create(body.title);
        return sendJson(res, 201, { task });
      }

      const taskMatch = path.match(/^\/tasks\/(\d+)\/toggle$/);
      if (req.method === "PATCH" && taskMatch) {
        const updated = store.toggle(taskMatch[1]);
        if (!updated) return sendJson(res, 404, { error: "Task not found" });
        return sendJson(res, 200, { task: updated });
      }

      const deleteMatch = path.match(/^\/tasks\/(\d+)$/);
      if (req.method === "DELETE" && deleteMatch) {
        const deleted = store.remove(deleteMatch[1]);
        if (!deleted) return sendJson(res, 404, { error: "Task not found" });
        return sendJson(res, 200, { deleted: true });
      }

      return sendJson(res, 404, { error: "Route not found" });
    } catch (err) {
      const code = err.statusCode ?? 500;
      return sendJson(res, code, { error: err.message || "Internal server error" });
    }
  });
}

// Start the server only when executed directly (not when imported by tests)
const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/").split("/").pop());

if (isMain) {
  const port = Number(process.env.PORT ?? 3000);
  const host = process.env.HOST ?? "0.0.0.0";
  const server = createApp();

  server.listen(port, host, () => {
    console.log(`TaskFlow API listening on http://${host}:${port}`);
  });

  // Graceful shutdown ensures Docker `stop` exits cleanly without waiting 10s timeout
  const shutdown = (signal) => {
    console.log(`Received ${signal}, shutting down gracefully...`);
    server.close(() => process.exit(0));
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}
