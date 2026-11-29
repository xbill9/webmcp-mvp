// @ts-check
/// <reference types="webmcp-types" />

/** @type {{ id: number, title: string, done: boolean }[]} */
const todos = [];
let nextId = 1;

const list = /** @type {HTMLUListElement} */ (document.getElementById("list"));
const form = /** @type {HTMLFormElement} */ (document.getElementById("add-form"));
const statusEl = /** @type {HTMLElement} */ (document.getElementById("status"));

function render() {
  list.replaceChildren(
    ...todos.map((t) => {
      const li = document.createElement("li");
      li.textContent = `#${t.id} ${t.title}`;
      li.className = t.done ? "done" : "";
      return li;
    }),
  );
}

/** @param {string} title */
function addTodo(title) {
  const todo = { id: nextId++, title: title.trim(), done: false };
  todos.push(todo);
  render();
  return todo;
}

// Human path and agent path share the same form handler.
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const title = String(new FormData(form).get("title") ?? "");
  const todo = addTodo(title);
  form.reset();
  // When an agent invoked the form, hand it a result instead of navigating.
  if (e.agentInvoked && e.respondWith) e.respondWith(Promise.resolve(`Added #${todo.id}: ${todo.title}`));
});

if (!document.modelContext) {
  statusEl.textContent =
    "WebMCP not available. Enable chrome://flags/#enable-webmcp-testing and relaunch Chrome.";
} else {
  statusEl.className = "on";
  statusEl.textContent = "WebMCP is on: 3 tools registered (see DevTools → Application → WebMCP).";

  // Imperative tool 1: write.
  document.modelContext.registerTool({
    name: "add_todo",
    description: "Adds a to-do item and returns it with its new id.",
    inputSchema: {
      type: "object",
      properties: { title: { type: "string", description: "Text of the to-do item." } },
      required: ["title"],
    },
    execute: async ({ title }) => JSON.stringify(addTodo(title)),
  });

  // Imperative tool 2: read-only, with an engine-side filter and an exact count.
  document.modelContext.registerTool({
    name: "list_todos",
    description:
      "Lists to-do items. Filter with status; the response includes the exact count, so never count items yourself.",
    inputSchema: {
      type: "object",
      properties: {
        status: { type: "string", enum: ["all", "open", "done"], description: "Which items to return. Default all." },
      },
    },
    annotations: { readOnlyHint: true },
    execute: async ({ status = "all" }) => {
      const items = todos.filter((t) => status === "all" || (status === "done") === t.done);
      return JSON.stringify({ status, count: items.length, items });
    },
  });

  // Imperative tool 3: state change, with an error path.
  document.modelContext.registerTool({
    name: "complete_todo",
    description: "Marks the to-do item with the given id as done.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "integer", description: "Id returned by add_todo or list_todos." } },
      required: ["id"],
    },
    execute: async ({ id }) => {
      const todo = todos.find((t) => t.id === id);
      if (!todo) throw new Error(`No to-do with id ${id}`);
      todo.done = true;
      render();
      return JSON.stringify(todo);
    },
  });
}
