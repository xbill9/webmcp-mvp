// One-command demo: serves the page and opens a dedicated Chrome window with
// WebMCP and on-device tool calling switched on and the agent extension loaded.
// Uses its own profile, so your normal Chrome is untouched. Close the window to stop.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import puppeteer from "puppeteer-core";
import { startServer } from "./server.mjs";

const PORT = Number(process.env.PORT ?? 8137);
const CHROME = process.env.CHROME_PATH ?? "/usr/bin/google-chrome";
const EXT = process.env.EXTENSION_DIR ?? join(homedir(), "webmcp-extension", "dist");
const PROFILE = join(homedir(), ".cache", "webmcp-demo", "profile");
const HEADLESS = process.env.HEADLESS === "1"; // self-check mode, no window

// Same effect as switching these on in chrome://flags, but only for this profile.
mkdirSync(PROFILE, { recursive: true });
const localState = join(PROFILE, "Local State");
if (!existsSync(localState)) {
  writeFileSync(localState, JSON.stringify({
    browser: { enabled_labs_experiments: ["enable-webmcp-testing@1", "prompt-api-tool-use@1"] },
  }));
}

const hasExt = existsSync(join(EXT, "manifest.json"));
const server = await startServer(PORT);
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: HEADLESS,
  userDataDir: PROFILE,
  defaultViewport: null,
  pipe: true, // required for enableExtensions
  enableExtensions: hasExt ? [EXT] : false,
  ignoreDefaultArgs: ["--enable-automation"],
});
const [page] = await browser.pages();
await page.goto(`http://localhost:${PORT}/`);
const tools = await page.evaluate(async () => (await document.modelContext?.getTools?.())?.length ?? 0);

console.log(`Page:      http://localhost:${PORT}/  (${tools} WebMCP tools)`);
console.log(`Extension: ${hasExt ? "loaded from " + EXT : "not found — run `make extension` for the agent side panel"}`);
console.log("Close the Chrome window to stop.");

if (HEADLESS) {
  await browser.close();
} else {
  await new Promise((r) => browser.on("disconnected", r));
}
server.close();
