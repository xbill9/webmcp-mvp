// Headless check of the page's WebMCP tools: discovery, schemas, results, errors.
// No model and no API key: tools are called directly through puppeteer's page.webmcp.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import puppeteer from "puppeteer-core";
import { startServer } from "./server.mjs";

const CHROME = process.env.CHROME_PATH ?? "/usr/bin/google-chrome";
let server, browser, page;

before(async () => {
  server = await startServer();
  browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ["--enable-features=WebMCP"],
  });
  page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(() => document.modelContext !== undefined);
});
after(async () => {
  await browser?.close();
  server?.close();
});

const tool = (name) => page.webmcp.tools().find((t) => t.name === name);
const call = (name, args) => tool(name).execute(args);
// The page returns JSON text; Chrome hands it back already parsed.
const output = async (name, args) => {
  const res = await call(name, args);
  assert.equal(res.status, "Completed", res.exception?.description);
  return typeof res.output === "string" ? JSON.parse(res.output) : res.output;
};

test("page registers the three imperative tools and the form tool", () => {
  const names = page.webmcp.tools().map((t) => t.name).sort();
  assert.deepEqual(names, ["add_todo", "add_todo_form", "complete_todo", "list_todos"]);
});

test("list_todos is annotated read-only", () => {
  // The page sets readOnlyHint; the DevTools protocol reports it as readOnly.
  assert.equal(tool("list_todos").annotations?.readOnly, true);
});

test("add, complete and filter round-trip with exact counts", async () => {
  for (const title of ["milk", "eggs", "bread"]) {
    const res = await call("add_todo", { title });
    assert.equal(res.status, "Completed", res.exception?.description);
  }
  assert.equal((await call("complete_todo", { id: 2 })).status, "Completed");

  const open = await output("list_todos", { status: "open" });
  const done = await output("list_todos", { status: "done" });
  assert.equal(open.count, 2);
  assert.equal(done.count, 1);
  assert.equal(done.items[0].title, "eggs");

  const struck = await page.$$eval("li.done", (els) => els.map((e) => e.textContent));
  assert.deepEqual(struck, ["#2 eggs"]);
});

test("complete_todo reports an error for an unknown id", async () => {
  const res = await call("complete_todo", { id: 999 });
  assert.equal(res.status, "Error");
  // A thrown Error arrives in exception.description; errorText is empty.
  assert.match(res.exception?.description ?? res.errorText ?? "", /No to-do with id 999/);
});
