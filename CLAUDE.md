# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Minimal WebMCP demo. `public/app.js` is plain JavaScript checked by `tsc` through `// @ts-check` and `webmcp-types`; keep it build-free (no bundler, no .ts sources).

## Commands

`make check` runs lint, typecheck, test and smoke; run it before every commit. `make smoke` serves the page on a free port of its own (test/smoke.mjs), so it runs while `make demo` holds 8137. `make demo` needs a desktop session and `make extension` run once. Default port 8137, override with `PORT=`. `make agent` needs `npm run server` running in `~/webmcp-extension` (Gemini key in its `.env`; set `PORT=` there and rebuild if 3000 is taken); `RUNS=` and `CONFIRM=deny` adjust it.

## Gotchas

- Through puppeteer's `page.webmcp` (Chrome 158): annotations come back renamed (`readOnlyHint` → `readOnly`), JSON-text results come back already parsed in `output`, and a thrown error leaves `errorText` empty with the message in `exception.description`.
- Branded Chrome ignores `--load-extension`. `test/demo.mjs` loads the extension with puppeteer's `enableExtensions` and `pipe: true`.
- `test/demo.mjs` switches on the chrome://flags by writing `Local State` into `~/.cache/webmcp-demo/profile`, and only when the profile is first created. To change flags, delete that folder.
- `webmcp-types` 0.2.1 has no types for the declarative form API; `public/declarative.d.ts` fills the gap. Drop it once upstream adds them.
- `make smoke` finds Chrome with `--chrome-channel chrome` and ignores `CHROME_PATH`.
- Tools that return lists also return the exact `count`, computed in the page, and their descriptions tell the agent to quote it.

## Repo

Public at github.com/xbill9/webmcp-mvp (`origin`); `private` is the old private copy. Commit straight to `main`. Keep keys, tokens and details about this machine out of committed files; `~/webmcp-extension/.env` holds an auth token and lives outside the repo.
