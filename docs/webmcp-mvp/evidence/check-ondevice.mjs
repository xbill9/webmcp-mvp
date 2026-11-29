// Is Chrome's on-device model (Prompt API) available here, with prompt-api-tool-use on?
import puppeteer from "puppeteer-core";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startServer } from "../../../test/server.mjs";
const prof = mkdtempSync(join(tmpdir(), "webmcp-lm-"));
writeFileSync(join(prof, "Local State"), JSON.stringify({ browser: { enabled_labs_experiments: ["enable-webmcp-testing@1", "prompt-api-tool-use@1"] } }));
const s = await startServer();
for (const headless of [true, false]) {
  const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless, userDataDir: prof, pipe: true });
  const p = await b.newPage();
  await p.goto(`http://localhost:${s.address().port}/`);
  const a = await p.evaluate(async () => (typeof LanguageModel === "undefined" ? "no LanguageModel" : await LanguageModel.availability()));
  console.log(`headless=${headless} LanguageModel.availability(): ${a}`);
  await b.close();
}
s.close();
