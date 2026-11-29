# Running the WebMCP demo

The demo has three parts: a to-do page that gives an agent four tools, a Chrome window you can run those tools from, and checks that test the tools without a model.

Measured on Linux with Chrome 158.0.8127.88 (stable) and Node 26.9.0, 2026-11-29.

---

#### What you need

- **Google Chrome**, version 155 or newer. `make demo` and `make test` look for it at `/usr/bin/google-chrome`; set `CHROME_PATH` if yours is somewhere else. `make smoke` finds the installed stable Chrome by itself.
- **Node.js** 22.18 or newer. The agent extension needs at least this version.
- **GitHub CLI** (`gh`), used once to fetch the agent extension.
- A desktop session. `make demo` opens a real window.

No API key is needed for anything below, except the fallback in the last step.

---

#### Step 1 — Install

```
git clone https://github.com/xbill9/webmcp-mvp ~/webmcp
cd ~/webmcp
make install
make extension
```

- `make install` installs this project's tools into `node_modules/`.
- `make extension` downloads Google's example agent extension into `~/webmcp-extension` and builds it. It is pinned to commit `f5681de` and only needs to run once.

---

#### Step 2 — Open the demo

```
make demo
```

A separate Chrome window opens on http://localhost:8137/. The terminal prints:

```
Page:      http://localhost:8137/  (4 WebMCP tools)
Extension: loaded from /home/<you>/webmcp-extension/dist
Close the Chrome window to stop.
```

This window uses its own profile in `~/.cache/webmcp-demo`, with two Chrome flags switched on: **WebMCP** and **on-device tool calling**. Your everyday Chrome and its settings stay as they are.

The banner at the top of the page is green when WebMCP is on.

To stop, close the window.

---

#### Step 3 — Run the tools yourself

1. In the demo window, press **F12**.
2. Open the **Application** tab, then **WebMCP** in the left sidebar.
3. Under **Available tools** you see four tools. Pick one, type its input, and click **Run tool**.

Try them in this order:

| Tool | Input | What happens |
|---|---|---|
| `add_todo` | `{"title": "milk"}` | "#1 milk" appears on the page |
| `add_todo` | `{"title": "eggs"}` | "#2 eggs" appears |
| `complete_todo` | `{"id": 1}` | milk is crossed out |
| `list_todos` | `{"status": "open"}` | returns `"count":1` and the eggs item |
| `complete_todo` | `{"id": 99}` | an error: "No to-do with id 99" |
| `add_todo_form` | `{"title": "bread"}` | the form is outlined in blue with "bread" filled in; click **Add** to submit it |

**Invoked tools** keeps a log of every call with its input, output and status.

---

#### Step 4 — Let an agent run them

1. In the demo window, click the puzzle-piece icon, then **WebMCP Extension**. A side panel opens.
2. Click **Got it** on the first screen. The panel lists the page's four tools.
3. Open **Settings → Model** and turn on **On-device model**. The model downloads the first time, with a progress bar.
4. Type a request:

| Request | What the agent should do |
|---|---|
| `Add milk, eggs and bread to my list.` | call `add_todo` three times, asking your permission before each call |
| `Mark eggs as done.` | call `list_todos` to find the id, then `complete_todo` |
| `How many items are still open?` | call `list_todos` with `status: "open"` without asking, and answer 2 |

The agent asks before `add_todo` and `complete_todo` because they change the page. It runs `list_todos` straight away because that tool is marked read-only.

⚠️ On the machine this was written on, Chrome's on-device model reported `unavailable`. If yours does too, use Step 5.

---

#### Step 5 — Use a cloud model instead (optional)

1. Open `~/webmcp-extension/.env` and set `GEMINI_API_KEY=` to your key. The model is set by `MODEL=` in the same file (default `google:gemini-3.6-flash`; OpenAI, Anthropic and Ollama also work).
2. In a second terminal:
   ```
   cd ~/webmcp-extension
   npm run server
   ```
   It listens on http://localhost:3000 and prints a link to a log page that shows every model request.
3. In the side panel, **Settings → Model**, turn **On-device model** off.

If port 3000 is taken, add `PORT=3100` to the same `.env` and run `npm run build` again so the extension points at it.

To run the agent without a window, with the server from step 2 running:

```
RUNS=5 make agent
```

It sends each request in `evals/agent.json` through the extension in headless Chrome, answers the permission prompts, and checks which tools the agent called with which arguments. `CONFIRM=deny make agent` answers every prompt with deny instead.

---

#### Step 6 — Run the checks

```
make check
```

This runs four checks in a headless Chrome. It needs no model and no window:

| Command | What it checks |
|---|---|
| `make lint` | code style, with any warning failing the check |
| `make typecheck` | each tool's code against its declared inputs |
| `make test` | finds all four tools, calls them, and checks results, counts and errors |
| `make smoke` | runs the calls in `evals/smoke.json` with Google's `webmcp-evals` tool |

A passing run ends with:

```
ℹ pass 4
ℹ fail 0
...
Passed steps: 5/5 across 3 case(s).
```

---

#### 🔎 Tip: if something goes wrong

- ❌ **Banner is red.** WebMCP is off in that window. Delete `~/.cache/webmcp-demo` and run `make demo` again. The flags are written when the profile is first created.
- ❌ **`Extension: not found`.** Run `make extension`.
- ❌ **`EADDRINUSE` on port 8137.** Something else holds the port. Use another one: `PORT=8200 make demo`.
- ❌ **Chrome not found.** Point at yours: `CHROME_PATH=/path/to/chrome make demo` (also works for `make test`).
- ⚠️ **`make install` is slow.** It depends on the npm registry. On this machine one run took over five minutes.

---

#### 🔎 Tip: your everyday Chrome

To use WebMCP in your normal browser instead of the demo window:

1. Open `chrome://flags/#enable-webmcp-testing`, set it to **Enabled** and relaunch.
2. Run `make serve` and open http://localhost:8137/.
3. For the agent, also enable `chrome://flags/#prompt-api-tool-use`, then load the extension by hand: `chrome://extensions` → **Developer mode** → **Load unpacked** → `~/webmcp-extension/dist`.

---

#### All commands

| Command | What it does |
|---|---|
| `make install` | install this project's tools |
| `make extension` | download and build the agent extension (once) |
| `make demo` | open the demo window with everything switched on |
| `make serve` | serve the page on port 8137 for your own browser |
| `make lint` | style check |
| `make typecheck` | check tool code against its declared inputs |
| `make test` | headless test of every tool |
| `make smoke` | `webmcp-evals` run of `evals/smoke.json` |
| `make agent` | send `evals/agent.json` through the agent extension (needs its model server) |
| `make check` | lint, typecheck, test and smoke together |
| `make clean` | remove `node_modules` and `webmcp-evals` reports |

#### References

- [WebMCP developer docs](https://developer.chrome.com/docs/ai/webmcp)
- [DevTools WebMCP pane](https://developer.chrome.com/docs/devtools/application/webmcp)
- [webmcp-extension](https://github.com/GoogleChromeLabs/webmcp-extension), the agent side panel
- [webmcp-tools](https://github.com/GoogleChromeLabs/webmcp-tools), which includes `webmcp-evals`
- [webmcp-types](https://github.com/webmachinelearning/webmcp-types)
