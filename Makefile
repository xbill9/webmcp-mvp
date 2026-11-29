# Minimal WebMCP demo: one to-do page with four tools, type-checked and tested headless in Chrome.

PORT ?= 8137

.PHONY: all help install demo extension agent serve lint typecheck test smoke check clean

all: help

help:
	@echo "make install     npm install (puppeteer-core, typescript, webmcp-types, webmcp-evals)"
	@echo "make demo        open a Chrome window with WebMCP on, the agent extension loaded, the page open"
	@echo "make extension   clone and build the agent extension into ~/webmcp-extension (once)"
	@echo "make agent       send evals/agent.json through the extension agent (needs its model server; RUNS=5)"
	@echo "make serve       serve public/ on http://localhost:$(PORT)/ (foreground)"
	@echo "make lint        oxlint over public/ and test/"
	@echo "make typecheck   tsc checks every execute() handler against its inputSchema"
	@echo "make test        headless Chrome: discover, call and assert every tool (no model, no key)"
	@echo "make smoke       webmcp-evals smoke run of evals/smoke.json (no model, no key)"
	@echo "make check       lint + typecheck + test + smoke"
	@echo "make clean       remove node_modules and .evals reports"

install:
	npm install

demo:
	node test/demo.mjs

# Pinned to the commit the setup steps were written against.
EXT_DIR ?= $(HOME)/webmcp-extension
EXT_SHA := f5681debc5203dc50872f6364f77ca3ad8718e24
extension:
	test -d $(EXT_DIR) || gh repo clone GoogleChromeLabs/webmcp-extension $(EXT_DIR)
	cd $(EXT_DIR) && git checkout -q $(EXT_SHA) && (test -f .env || cp .env.example .env) && npm install && npm run build

# Needs a model: run `npm run server` in ~/webmcp-extension with GEMINI_API_KEY in its .env.
agent:
	node test/agent.mjs

serve:
	PORT=$(PORT) node test/server.mjs

lint:
	npx oxlint --deny-warnings public test
	@echo "lint OK"

typecheck:
	npx tsc -p tsconfig.json

test:
	node --test test/

# webmcp-evals needs a live URL; test/smoke.mjs serves the page on a free port for it.
smoke:
	node test/smoke.mjs

check: lint typecheck test smoke

clean:
	rm -rf node_modules .evals
