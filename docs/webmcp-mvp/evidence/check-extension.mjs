// Does branded Chrome load an unpacked extension from --load-extension, or only via puppeteer enableExtensions?
import puppeteer from "puppeteer-core";
import { homedir } from "node:os";
const ext = homedir() + "/webmcp-extension/dist";
const workers = (b) => b.targets().filter((t) => t.url().startsWith("chrome-extension://")).map((t) => t.type());
let b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: true, ignoreDefaultArgs: ["--disable-extensions"],
  args: [`--load-extension=${ext}`, `--disable-extensions-except=${ext}`] });
await new Promise((r) => setTimeout(r, 3000));
console.log("--load-extension: extension targets =", JSON.stringify(workers(b)));
await b.close();
b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: true, pipe: true, enableExtensions: [ext] });
await new Promise((r) => setTimeout(r, 3000));
console.log("enableExtensions: extension targets =", JSON.stringify(workers(b)));
await b.close();
