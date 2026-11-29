// What Chrome hands back through puppeteer's page.webmcp: tool shape, annotations, results, errors.
import puppeteer from "puppeteer-core";
import { startServer } from "../../../test/server.mjs";
const s = await startServer();
const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--enable-features=WebMCP"] });
const p = await b.newPage();
await p.goto(`http://127.0.0.1:${s.address().port}/`);
await p.waitForFunction(() => document.modelContext !== undefined);
const tools = p.webmcp.tools();
const t = (n) => tools.find((x) => x.name === n);
console.log("tools:", tools.map((x) => x.name).sort().join(", "));
console.log("list_todos annotations:", JSON.stringify(t("list_todos").annotations));
const ok = await t("add_todo").execute({ title: "milk" });
console.log("add_todo status:", ok.status, "| typeof output:", typeof ok.output, "| output:", JSON.stringify(ok.output));
const err = await t("complete_todo").execute({ id: 999 });
console.log("complete_todo(999) status:", err.status, "| errorText:", JSON.stringify(err.errorText), "| exception.description:", JSON.stringify(err.exception?.description?.split("\n")[0]));
await b.close(); s.close();
