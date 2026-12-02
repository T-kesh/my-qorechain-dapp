import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import assert from "node:assert/strict";

// Dependency-free Chrome DevTools smoke suite. Uses an isolated, disposable
// browser profile and never touches the user's normal browser or wallet.
const base = process.env.QORESCAN_URL || "http://127.0.0.1:3100";
const port = Number(process.env.QORESCAN_CDP_PORT || 9237);
const browser =
  process.env.CHROME_PATH ||
  [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].find(existsSync);
if (!browser)
  throw new Error("Set CHROME_PATH to an installed Chromium browser.");
await mkdir(".codex-work/browser-profile", { recursive: true });
await mkdir("docs/screenshots", { recursive: true });
const child = spawn(
  browser,
  [
    "--headless=new",
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${resolve(".codex-work/browser-profile")}`,
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-extensions",
    "about:blank",
  ],
  { windowsHide: true, stdio: "ignore" },
);
let socket;
let seq = 0;
const pending = new Map();
const runtimeErrors = [];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function until(task, label, timeout = 60000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try {
      if (await task()) return;
    } catch {}
    await sleep(250);
  }
  throw new Error(`Timeout: ${label}`);
}
function command(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++seq;
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`CDP timed out: ${method}`));
    }, 60000);
    pending.set(id, {
      resolve: (result) => {
        clearTimeout(timer);
        resolve(result);
      },
      reject: (error) => {
        clearTimeout(timer);
        reject(error);
      },
    });
    socket.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const result = await command("Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (result.exceptionDetails)
    throw new Error(
      result.exceptionDetails.text +
        ": " +
        (result.exceptionDetails.exception?.description || ""),
    );
  return result.result?.value;
}
const text = () => evaluate("document.body.innerText");
async function click(label) {
  const ok = await evaluate(
    `(() => { const button = [...document.querySelectorAll('button')].find(b => b.textContent.trim().startsWith(${JSON.stringify(label)})); if (!button || button.disabled) return false; button.click(); return true; })()`,
  );
  assert.ok(ok, `Button available: ${label}`);
}
async function screenshot(name) {
  const { data } = await command("Page.captureScreenshot", {
    format: "png",
    captureBeyondViewport: false,
  });
  await writeFile(`docs/screenshots/${name}.png`, Buffer.from(data, "base64"));
}
try {
  console.log(`Waiting for ${base}…`);
  await until(
    async () => (await fetch(base, { signal: AbortSignal.timeout(10000) })).ok,
    "app server startup",
    180000,
  );
  console.log("Application ready. Running isolated Chrome checks…");
  await until(
    async () => (await fetch(`http://127.0.0.1:${port}/json/version`)).ok,
    "browser startup",
    20000,
  );
  const target = await fetch(
    `http://127.0.0.1:${port}/json/new?${encodeURIComponent(base)}`,
    { method: "PUT" },
  ).then((r) => r.json());
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = reject;
  });
  socket.onmessage = (event) => {
    const data = JSON.parse(event.data);
    if (data.id && pending.has(data.id)) {
      const p = pending.get(data.id);
      pending.delete(data.id);
      data.error
        ? p.reject(new Error(JSON.stringify(data.error)))
        : p.resolve(data.result);
    }
    if (data.method === "Runtime.exceptionThrown")
      runtimeErrors.push(
        data.params.exceptionDetails.exception?.description ||
          data.params.exceptionDetails.text,
      );
  };
  await command("Runtime.enable");
  await command("Page.enable");
  await command("Emulation.setDeviceMetricsOverride", {
    width: 1440,
    height: 1050,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await until(
    async () => (await text()).includes("Find the risk."),
    "workspace loads",
  );
  await until(
    async () =>
      await evaluate("!!document.querySelector('main[data-ready=true]')"),
    "React hydration",
    120000,
  );
  await screenshot("workspace-desktop");
  const before = await evaluate(
    "performance.getEntriesByType('resource').filter(r => /api\\/scan/.test(r.name)).length",
  );
  await click("Inspect code");
  await until(
    async () =>
      (await text()).includes("Scan complete.") ||
      (await evaluate("!!document.querySelector('[role=alert]')")),
    "browser worker inspection",
  );
  assert.equal(
    await evaluate("document.querySelector('[role=alert]')?.textContent || ''"),
    "",
    "Local worker succeeds",
  );
  assert.match(await text(), /Classical exposure detected/);
  assert.match(await text(), /ECDSA/);
  const after = await evaluate(
    "performance.getEntriesByType('resource').filter(r => /api\\/scan/.test(r.name)).length",
  );
  assert.equal(after, before, "Local scan makes no scan API request");
  await sleep(300);
  await evaluate(
    "window.scrollTo({top:document.querySelector('.report-heading').getBoundingClientRect().top+scrollY-20,behavior:'instant'})",
  );
  await screenshot("report-desktop");
  await evaluate(
    "window.__createObjectURL=URL.createObjectURL; URL.createObjectURL=b=>{window.__exportBlob=b;return window.__createObjectURL(b)}",
  );
  await click("Evidence JSON");
  await evaluate(
    "(async()=>{window.__savedEvidence=JSON.parse(await window.__exportBlob.text())})()",
  );
  await evaluate(
    `(() => { const bad=structuredClone(window.__savedEvidence); bad.report.result.score=bad.report.result.score===100?99:100; const transfer=new DataTransfer(); transfer.items.add(new File([JSON.stringify(bad)],'tampered.json',{type:'application/json'})); const input=document.querySelector('input[type=file][hidden]'); input.files=transfer.files; input.dispatchEvent(new Event('change',{bubbles:true})); })()`,
  );
  await until(
    async () => (await text()).includes("Integrity check failed"),
    "tampered report rejected",
  );
  await evaluate(
    `(() => { const transfer=new DataTransfer(); transfer.items.add(new File([JSON.stringify(window.__savedEvidence)],'evidence.json',{type:'application/json'})); const input=document.querySelector('input[type=file][hidden]'); input.files=transfer.files; input.dispatchEvent(new Event('change',{bubbles:true})); })()`,
  );
  await until(
    async () => (await text()).includes("Report fingerprint verified locally"),
    "exported evidence re-imported",
  );
  await click("Migration plan");
  assert.match(await text(), /Acceptance criteria/);
  await screenshot("migration-desktop");
  await click("Scan workspace");
  await click("Try migration demo");
  await until(
    async () => (await text()).includes("Demonstration loaded."),
    "migration comparison",
  );
  assert.match(await text(), /Removed observations/);
  assert.match(await text(), /No migration tasks/);
  await click("Verify evidence");
  assert.match(await text(), /Give your report a receipt/);
  await click("Connect QoreX");
  await until(
    async () => (await text()).includes("Open this app in QoreX"),
    "missing wallet recovery",
  );
  // Wallet protocol checks are fixtures, not claims of live chain completion.
  await evaluate(
    `window.qorex = {native: { enable: async () => {}, getKey: async () => ({bech32Address:'qor1testaddressfixture'}), signAndBroadcast: async r => { window.__receiptMemo = r.memo; return {code:0, txHash:'${"a".repeat(64)}', shield:'downgraded'}; }}}`,
  );
  await click("Anchor fingerprint");
  await until(
    async () => (await text()).includes("not a confirmed hybrid proof"),
    "downgraded signature rejection",
  );
  await evaluate(
    `window.qorex.native.signAndBroadcast = async r => { window.__receiptMemo=r.memo; return {code:0,txHash:'${"b".repeat(64)}',shield:'shielded'}; }`,
  );
  await click("Anchor fingerprint");
  await until(
    async () => (await text()).includes("QoreX reported a shielded"),
    "shielded response handling",
  );
  await evaluate(
    `window.__originalFetch=window.fetch; window.__receiptFixtureFetch=window.fetch=async (...args) => String(args[0]).includes('/cosmos/tx/') ? Response.json({tx_response:{txhash:'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',code:0,height:'42',timestamp:'2026-12-02T00:00:00Z'},tx:{body:{memo:window.__receiptMemo,messages:[{'@type':'/cosmos.bank.v1beta1.MsgSend',from_address:'qor1testaddressfixture',to_address:'qor1testaddressfixture',amount:[{denom:'uqor',amount:'1'}]}]}}}) : window.__originalFetch(...args)`,
  );
  await click("Verify receipt");
  await until(
    async () =>
      (await text()).includes("Receipt matches this report at block 42"),
    "receipt read-back fixture",
  );
  assert.match(await text(), /Hybrid signature verification is unavailable/);
  await evaluate(
    `window.fetch=async (...args) => {
      const res = await window.__receiptFixtureFetch(...args);
      const data = await res.json();
      data.tx_response.events = [{
        type: 'pqc_hybrid_verify',
        attributes: [
          {key: 'address', value: 'qor1testaddressfixture'},
          {key: 'algorithm_id', value: 'dilithium5'},
          {key: 'status', value: 'verified'},
        ],
      }];
      data.tx.signatures = [btoa('a'.repeat(64))];
      data.tx.body.extension_options = [{
        '@type': '/qorechain.pqc.v1.PQCHybridSignature',
        pqc_signature: btoa('a'.repeat(4627)),
      }];
      return Response.json(data);
    }`,
  );
  await click("Verify receipt");
  await until(
    async () =>
      (await text()).includes(
        "Diana validators verified the hybrid signature.",
      ),
    "validator verification fixture",
  );
  await evaluate("window.fetch=window.__originalFetch");
  await click("Evidence JSON");
  const portable = await evaluate(
    "(async()=>JSON.parse(await window.__exportBlob.text()))()",
  );
  assert.ok(
    portable.receipts.some(
      (r) => r.kind === "native" && r.transactionHash === "b".repeat(64),
    ),
    "Verified receipt pointer is exported with the report",
  );
  await click("Report history");
  assert.match(await text(), /Remember reports on this device/);
  assert.equal(
    await evaluate("localStorage.getItem('qorescan.history.v2')"),
    null,
    "History is not persisted by default",
  );
  await click("Detection rules");
  assert.match(await text(), /17 transparent rules/);
  await command("Emulation.setDeviceMetricsOverride", {
    width: 390,
    height: 844,
    deviceScaleFactor: 1,
    mobile: true,
  });
  const open = await evaluate(
    "(() => {document.querySelector('[aria-label=\"Open navigation\"]').click();return true})()",
  );
  assert.ok(open);
  await click("Scan workspace");
  await evaluate("window.scrollTo(0,0)");
  await sleep(400);
  assert.equal(
    await evaluate("document.documentElement.scrollWidth <= innerWidth"),
    true,
    "No horizontal overflow on mobile",
  );
  await screenshot("workspace-mobile");
  await click("Upload files");
  await evaluate(`(() => {
    const input = document.querySelector('input[type=file][multiple]');
    const files = new DataTransfer();
    files.items.add(new File(['fn main() {}'], 'demo.rs', {type: 'text/plain'}));
    files.items.add(new File(['export const ready = true;'], 'demo.ts', {type: 'text/plain'}));
    input.files = files.files;
    input.dispatchEvent(new Event('change', {bubbles: true}));
  })()`);
  await until(
    async () => (await text()).includes("demo.rs"),
    "file upload selection",
  );
  await click("Inspect code");
  await until(
    async () => (await text()).includes("2 uploaded files"),
    "mixed-language upload scan",
  );
  await command("Emulation.setDeviceMetricsOverride", {
    width: 1200,
    height: 630,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await command("Page.navigate", { url: `${base}/featured.svg` });
  await until(
    async () =>
      await evaluate(
        "location.pathname === '/featured.svg' && document.readyState === 'complete'",
      ),
    "featured artwork",
  );
  await screenshot("featured");
  await writeFile(
    "web/public/featured.png",
    await readFile("docs/screenshots/featured.png"),
  );
  assert.deepEqual(runtimeErrors, [], "No browser runtime exceptions");
  console.log(
    "PASS: desktop workspace, private worker scan, mixed-language uploads, findings, evidence export/import, tamper rejection, migration plan, comparison, wallet absence, downgraded response, native receipt fixture, opt-in history, rules, mobile navigation and layout. Screenshots: docs/screenshots/",
  );
} catch (error) {
  if (socket?.readyState === WebSocket.OPEN) {
    console.error("Browser state:", await text().catch(() => "unavailable"));
    console.error("Runtime errors:", runtimeErrors);
    await screenshot("failure").catch(() => undefined);
  }
  throw error;
} finally {
  socket?.close();
  child.kill();
  for (const p of pending.values()) p.reject(new Error("Browser closed"));
}
