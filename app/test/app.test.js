import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/server.js";
import { createTaskStore } from "../src/store.js";

describe("TaskStore unit tests", () => {
  it("creates, toggles, and deletes tasks", () => {
    const store = createTaskStore();
    const created = store.create("Write Dockerfile");
    assert.equal(created.id, 1);
    assert.equal(created.title, "Write Dockerfile");
    assert.equal(created.done, false);

    const toggled = store.toggle(1);
    assert.equal(toggled.done, true);

    assert.equal(store.remove(1), true);
    assert.equal(store.list().length, 0);
  });

  it("throws 400 when title is empty", () => {
    const store = createTaskStore();
    assert.throws(() => store.create("   "), /Task title is required/);
  });
});

describe("TaskFlow HTTP API tests", () => {
  let server;
  let baseUrl;

  before(async () => {
    server = createApp({ version: "test-1.0", env: "test" });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it("GET /health returns 200 ok", async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, "ok");
    assert.equal(body.service, "taskflow-api");
    assert.equal(body.version, "test-1.0");
  });

  it("POST /tasks creates a task and GET /tasks returns it", async () => {
    const createRes = await fetch(`${baseUrl}/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Learn CI/CD" }),
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.equal(created.task.title, "Learn CI/CD");

    const listRes = await fetch(`${baseUrl}/tasks`);
    assert.equal(listRes.status, 200);
    const listed = await listRes.json();
    assert.ok(listed.tasks.some((t) => t.title === "Learn CI/CD"));
  });

  it("POST /tasks rejects blank title with 400", async () => {
    const res = await fetch(`${baseUrl}/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "" }),
    });
    assert.equal(res.status, 400);
  });

  it("GET /unknown returns 404", async () => {
    const res = await fetch(`${baseUrl}/unknown`);
    assert.equal(res.status, 404);
  });
});
