// Takes the README screenshots from a running `npm run preview` with headless Chrome.
// No dependencies: talks to Chrome over the DevTools protocol (Node's built-in WebSocket).
// Usage: node scripts/screenshots.mjs [baseUrl] [outDir] [scenesFile]
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const BASE = process.argv[2] ?? "http://localhost:4173/";
const OUT = resolve(process.argv[3] ?? "screenshots");
const SCENES = resolve(process.argv[4] ?? "scripts/screenshot-scenes.json");
const CHROME =
  process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9333;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(
  CHROME,
  [
    "--headless=new",
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${mkdtempSync(join(tmpdir(), "bg-shots-"))}`,
    "--no-first-run",
    "--hide-scrollbars",
    "about:blank",
  ],
  { stdio: "ignore" },
);

async function targetWs() {
  for (let i = 0; i < 50; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = list.find((t) => t.type === "page");
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await sleep(200);
  }
  throw new Error("Chrome did not start");
}

const ws = new WebSocket(await targetWs());
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let id = 0;
const pending = new Map();
const logs = [];
ws.addEventListener("message", (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg);
    pending.delete(msg.id);
  } else if (msg.method === "Runtime.consoleAPICalled" || msg.method === "Log.entryAdded") {
    logs.push(JSON.stringify(msg.params).slice(0, 300));
  }
});
const send = (method, params = {}) =>
  new Promise((res, rej) => {
    const n = ++id;
    pending.set(n, (m) =>
      m.error ? rej(new Error(`${method}: ${m.error.message}`)) : res(m.result),
    );
    ws.send(JSON.stringify({ id: n, method, params }));
  });
const evaluate = async (expression) => {
  const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(`${expression}: ${r.exceptionDetails.text}`);
  return r.result.value;
};

await send("Page.enable");
await send("Runtime.enable");
await send("Log.enable");

const scenes = JSON.parse(readFileSync(SCENES, "utf8"));
for (const scene of scenes) {
  await send("Emulation.setDeviceMetricsOverride", {
    width: scene.width,
    height: scene.height,
    deviceScaleFactor: scene.scale ?? 1,
    mobile: false,
  });
  await send("Page.navigate", { url: BASE });
  await sleep(600);
  await evaluate(
    `localStorage.clear(); ${Object.entries(scene.storage ?? {})
      .map(
        ([k, v]) =>
          `localStorage.setItem(${JSON.stringify(k)}, ${JSON.stringify(JSON.stringify(v))});`,
      )
      .join("")} true`,
  );
  await send("Page.reload", { ignoreCache: true });
  await sleep(900);
  for (const step of scene.steps ?? []) {
    if (step.click) {
      await evaluate(
        `(() => { const el = [...document.querySelectorAll(${JSON.stringify(step.within ?? "button")})].find(e => e.textContent.trim() === ${JSON.stringify(step.click)} || e.getAttribute("aria-label") === ${JSON.stringify(step.click)}); if (!el) throw new Error("not found: ${step.click}"); el.click(); return true; })()`,
      );
    }
    if (step.tapPoint !== undefined) {
      // Taps the centre of a board location found via its data attribute.
      await evaluate(
        `(() => { const el = document.querySelector(${JSON.stringify(step.tapPoint)}); const r = el.getBoundingClientRect(); const svg = document.querySelector("svg.board"); svg.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 })); return true; })()`,
      );
    }
    if (step.eval) await evaluate(step.eval);
    await sleep(step.wait ?? 300);
  }
  const shot = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(OUT, `${scene.name}.png`), Buffer.from(shot.data, "base64"));
  console.log(`saved ${scene.name}.png`);
}
if (logs.length) console.log(`console:\n${logs.join("\n")}`);
ws.close();
chrome.kill();
