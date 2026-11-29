// Runs webmcp-evals smoke against this repo's page on a free port, so a server
// already holding 8137 (e.g. `make demo`) can't stand in for the page under test.
import { spawn } from "node:child_process";
import { startServer } from "./server.mjs";

const server = await startServer(0);
const url = `http://localhost:${server.address().port}/`;
const child = spawn("npx", ["webmcp-evals", "smoke", "-u", url, "-e", "evals/smoke.json", "--chrome-channel", "chrome", ...process.argv.slice(2)], { stdio: "inherit" });
child.on("exit", (code) => { server.close(); process.exit(code ?? 1); });
