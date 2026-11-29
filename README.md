# WebMCP minimal demo

One static to-do page that exposes four WebMCP tools to an in-browser agent, plus the three checks that prove they work: a type check, a headless test, and the Chrome team's smoke runner. No model and no API key are needed for any of them.

Measured on Chrome 158.0.8127.88 (stable), Node 26.9.0, Linux, 2026-11-29.

#### What the page exposes

| Tool | Kind | What it does |
|---|---|---|
| `add_todo` | imperative | adds an item, returns it with its id |
| `list_todos` | imperative, `readOnlyHint` | filters by `open`/`done`/`all`, returns the exact `count` with the items |
| `complete_todo` | imperative | marks an id done; throws for an unknown id |
| `add_todo_form` | declarative | the page's `<form toolname=…>`; same handler as a human submit |

All code is in `public/app.js` (about 100 lines) and `public/index.html`.

---

#### Quick start

Full walkthrough: [docs/RUNNING.md](docs/RUNNING.md).

```
make install
make extension   # once: clones and builds the agent extension into ~/webmcp-extension
make demo
```

`make demo` opens a separate Chrome window, with its own profile in `~/.cache/webmcp-demo`. In that window WebMCP and on-device tool calling are already switched on, the agent extension is loaded, and the page is open. Press F12 → **Application** → **WebMCP** to run the tools by hand, or click the extension icon to let the agent run them. Close the window to stop.

---

#### Step 1 — Turn WebMCP on in Chrome

For your own browser: open `chrome://flags/#enable-webmcp-testing`, set **Enabled**, relaunch.
For automation: launch Chrome with `--enable-features=WebMCP` (what `test/` and `webmcp-evals` do).
For real users on your origin: the WebMCP origin trial, from Chrome 149.

#### Step 2 — Install and serve

```
make install
make serve        # http://localhost:8137/
```

The banner on the page turns green when `document.modelContext` exists.

#### Step 3 — Look at the tools by hand

DevTools → **Application** → **WebMCP**. *Available tools* lists the four tools; **Run tool** calls one with JSON input; *Invoked tools* shows each call's input, output and status.

#### Step 4 — Validate the schemas (`make typecheck`)

`webmcp-types` infers each `execute()` argument from its inline `inputSchema`. `app.js` is plain JavaScript with `// @ts-check`, so `tsc` checks it with no build step. A handler that destructures `{ idx }` from a schema that declares `id` fails:

```
public/app.js(87,23): error TS2339: Property 'idx' does not exist on type '{ id: number; }'.
```

`webmcp-types` 0.2.1 has no types for the declarative form API, so `public/declarative.d.ts` adds `SubmitEvent.agentInvoked` and `respondWith`.

#### Step 5 — Test headless (`make test`)

`test/webmcp.test.mjs` launches Chrome through `puppeteer-core`, whose `page.webmcp` lists and calls the page's tools directly. Four tests: all four tools are discovered, `list_todos` is read-only, add → complete → filter returns exact counts and strikes the right item in the DOM, and an unknown id returns an error.

```
ℹ tests 4
ℹ pass 4
ℹ fail 0
```

#### Step 6 — Smoke-test with `webmcp-evals` (`make smoke`)

`evals/smoke.json` is in the `webmcp-evals` format: a user message plus the tool calls it should produce. `smoke` mode skips the model and runs the expected calls in order against the live page, so the same file later drives a real model eval (`webmcp-evals browser` / `simulate`, which need a key).

```
Passed steps: 5/5 across 3 case(s).
```

`make check` runs `make lint` (oxlint, warnings fail) and Steps 4–6.

---

#### 🔎 Tip: what Chrome hands back

Read through `page.webmcp` on Chrome 158, three things differ from the page-side API:

- ⚠️ Annotations are renamed: the page sets `readOnlyHint`, the tool reports `readOnly` (also `untrustedContent`, `consequential`, `debugging`).
- ⚠️ A tool that returns JSON text comes back with `output` already parsed into an object.
- ⚠️ A thrown `Error` gives `status: "Error"` with an empty `errorText`; the message is in `exception.description`.

#### 🔎 Tip: let the tool count

`list_todos` filters and counts in the page and returns `count`, and its description tells the agent to quote it. An agent handed raw rows and asked to count them miscounts; the engine does not.

---

#### Next: an agent driving the page

`make agent` sends `evals/agent.json` through webmcp-extension in headless Chrome; see [docs/RUNNING.md](docs/RUNNING.md) Step 5 for the model server it needs. Two routes, both from the Chrome team:

- [webmcp-extension](https://github.com/GoogleChromeLabs/webmcp-extension) — a side-panel agent that lists the page's tools and runs prompts against them, with a local Node server (Gemini, OpenAI, Anthropic, Ollama) or on-device through the Prompt API (`chrome://flags/#prompt-api-tool-use`).
- [Chrome DevTools MCP](https://github.com/ChromeDevTools/chrome-devtools-mcp) with `--categoryExperimentalWebmcp`, which gives a coding agent `list_webmcp_tools` and `execute_webmcp_tool`.

#### References

- [WebMCP developer docs](https://developer.chrome.com/docs/ai/webmcp) · [imperative API](https://developer.chrome.com/docs/ai/webmcp/imperative-api) · [declarative API](https://developer.chrome.com/docs/ai/webmcp/declarative-api) · [DevTools WebMCP pane](https://developer.chrome.com/docs/devtools/application/webmcp)
- [webmcp-types](https://github.com/webmachinelearning/webmcp-types) 0.2.1
- [webmcp-tools](https://github.com/GoogleChromeLabs/webmcp-tools) — demos, `webmcp-evals` 0.1.1, `webmcp-skills`
- [webmcp-extension](https://github.com/GoogleChromeLabs/webmcp-extension)
