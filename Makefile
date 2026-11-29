# Minimal WebMCP demo: one to-do page with four tools, type-checked and tested headless in Chrome.

PORT ?= 8137

.PHONY: all help install serve lint typecheck test smoke check clean

all: help

help:
	@echo "make install     npm install (puppeteer-core, typescript, webmcp-types, webmcp-evals)"
	@echo "make serve       serve public/ on http://localhost:$(PORT)/ (foreground)"
	@echo "make lint        oxlint over public/ and test/"
	@echo "make typecheck   tsc checks every execute() handler against its inputSchema"
	@echo "make test        headless Chrome: discover, call and assert every tool (no model, no key)"
	@echo "make smoke       webmcp-evals smoke run of evals/smoke.json (no model, no key)"
	@echo "make check       lint + typecheck + test + smoke"
	@echo "make clean       remove node_modules and .evals reports"

install:
	npm install

serve:
	PORT=$(PORT) node test/server.mjs

lint:
	npx oxlint --deny-warnings public test
	@echo "lint OK"

typecheck:
	npx tsc -p tsconfig.json

test:
	node --test test/

# webmcp-evals needs a live URL, so start the server, run, and stop it on any exit.
smoke:
	PORT=$(PORT) node test/server.mjs & pid=$$!; trap "kill $$pid" EXIT; sleep 1; \
	npx webmcp-evals smoke -u http://localhost:$(PORT)/ -e evals/smoke.json --chrome-channel chrome

check: lint typecheck test smoke

clean:
	rm -rf node_modules .evals
