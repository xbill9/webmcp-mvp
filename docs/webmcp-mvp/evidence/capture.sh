#!/usr/bin/env bash
# Re-captures every figure the article quotes. Run from anywhere: bash docs/webmcp-mvp/evidence/capture.sh
set -u
cd "$(dirname "$0")"
ROOT=../../..
strip() { sed 's/\x1b\[[0-9;]*m//g'; }
{
  echo "# captured $(date -u +%FT%TZ) on $(uname -sr)"
  google-chrome --version; echo "node $(node --version)"
  for p in puppeteer-core typescript webmcp-types webmcp-evals oxlint; do
    echo "$p $(node -p "require('$ROOT/node_modules/$p/package.json').version")"; done
  echo "webmcp-extension commit $(git -C ~/webmcp-extension rev-parse HEAD)"
} > versions.txt
(cd $ROOT && make check 2>&1 | strip) > make-check.txt
# Type check catches a handler that reads a field its schema does not declare.
tmp=$(mktemp -d); cp -r $ROOT/public $ROOT/tsconfig.json "$tmp"/; ln -s "$(cd $ROOT && pwd)/node_modules" "$tmp/node_modules"
sed -i 's/({ id }) => {/({ idx }) => {/' "$tmp/public/app.js"
(cd "$tmp" && npx tsc -p tsconfig.json 2>&1; echo "tsc exit $?") > typecheck-mismatch.txt; rm -rf "$tmp"
node check-results.mjs > check-results.txt 2>&1
node check-extension.mjs > check-extension.txt 2>&1
node check-flags.mjs > check-flags.txt 2>&1
wc -l $ROOT/public/app.js > app-js-lines.txt
node check-ondevice.mjs > check-ondevice.txt 2>&1
# Agent runs need the extension's model server (see test/agent.mjs); summaries are recomputed from the saved reports.
python3 agent-summary.py agent-report.json > agent-summary.txt
python3 agent-summary.py agent-deny-report.json > agent-deny-summary.txt
