// Sends each request in evals/agent.json through the webmcp-extension agent (headless)
// and checks the tool calls it makes. Needs the extension built (make extension) and its
// model server running: cd ~/webmcp-extension && npm run server (GEMINI_API_KEY in its .env).
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { startServer } from "./server.mjs";

const EXT_DIR = process.env.EXT_DIR ?? join(homedir(), "webmcp-extension");
const envPort = existsSync(join(EXT_DIR, ".env")) && readFileSync(join(EXT_DIR, ".env"), "utf8").match(/^PORT=(\d+)/m);
const modelUrl = `http://127.0.0.1:${envPort ? envPort[1] : 3000}/`;
try { await fetch(modelUrl); } catch {
  console.error(`No model server at ${modelUrl}. Start it: cd ${EXT_DIR} && npm run server`);
  process.exit(2);
}

const server = await startServer(0);
const url = `http://localhost:${server.address().port}/`;
const args = ["webmcp-evals", "browser", "-u", url, "-e", process.env.EVALS ?? "evals/agent.json",
  "--extension", join(EXT_DIR, "dist"), "--headless", "--chrome-channel", "chrome",
  "--confirm-policy", process.env.CONFIRM ?? "allow-once", "-r", process.env.RUNS ?? "1", ...process.argv.slice(2)];
const child = spawn("npx", args, { stdio: "inherit" });
child.on("exit", (code) => { server.close(); process.exit(code ?? 1); });
