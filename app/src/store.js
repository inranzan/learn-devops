// Simple in-memory task store.
// In production, this could be backed by PostgreSQL (see docker/compose.yaml).

export function createTaskStore(initialTasks = []) {
  let nextId = 1;
  const tasks = initialTasks.map((t) => ({
    id: nextId++,
    title: String(t.title),
    done: Boolean(t.done),
    createdAt: new Date().toISOString(),
  }));

  return {
    list() {
      return [...tasks];
    },

    create(title) {
      if (typeof title !== "string" || title.trim().length === 0) {
        const err = new Error("Task title is required");
        err.statusCode = 400;
        throw err;
      }

      const task = {
        id: nextId++,
        title: title.trim(),
        done: false,
        createdAt: new Date().toISOString(),
      };
      tasks.push(task);
      return task;
    },

    toggle(id) {
      const task = tasks.find((t) => t.id === Number(id));
      if (!task) return null;
      task.done = !task.done;
      return task;
    },

    remove(id) {
      const idx = tasks.findIndex((t) => t.id === Number(id));
      if (idx === -1) return false;
      tasks.splice(idx, 1);
      return true;
    },
  };
}
