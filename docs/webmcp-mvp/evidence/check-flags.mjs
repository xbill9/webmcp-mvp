// Do chrome://flags written into a fresh profile's Local State take effect?
import puppeteer from "puppeteer-core";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startServer } from "../../../test/server.mjs";
const prof = mkdtempSync(join(tmpdir(), "webmcp-flags-"));
writeFileSync(join(prof, "Local State"), JSON.stringify({ browser: { enabled_labs_experiments: ["enable-webmcp-testing@1", "prompt-api-tool-use@1"] } }));
const s = await startServer();
const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: true, userDataDir: prof });
const p = await b.newPage();
await p.goto("chrome://version");
const m = (await p.evaluate(() => document.body.innerText)).match(/--flag-switches-begin.*?--flag-switches-end/s);
console.log("flag switches:", m ? m[0] : "none");
await p.goto(`http://127.0.0.1:${s.address().port}/`);
console.log("typeof document.modelContext:", await p.evaluate(() => typeof document.modelContext));
await b.close(); s.close();
