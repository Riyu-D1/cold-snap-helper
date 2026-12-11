import { spawn } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";

const HTTP_PORT = 8125;
const CDP_PORT = 9225;
const CHROME = process.env.CHROME_BIN || "google-chrome";
const OUT = "docs/screenshots";

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitFor(check, description, timeoutMs = 10000) {
  const started = performance.now();
  let lastError;
  while (performance.now() - started < timeoutMs) {
    try {
      const value = await check();
      if (value) return value;
    } catch (error) {
      lastError = error;
    }
    await sleep(100);
  }
  throw new Error(`Timed out waiting for ${description}${lastError ? `: ${lastError.message}` : ""}`);
}

async function cdpTarget() {
  await waitFor(async () => (await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`)).ok, "Chrome CDP");
  const response = await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?about:blank`, { method: "PUT" });
  if (!response.ok) throw new Error(`Could not create Chrome target: ${response.status}`);
  return response.json();
}

function connect(wsUrl) {
  const socket = new WebSocket(wsUrl);
  let nextId = 1;
  const pending = new Map();
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) reject(new Error(message.error.message));
      else resolve(message.result);
    }
  });
  return new Promise((resolve, reject) => {
    socket.addEventListener("open", () => resolve({
      send(method, params = {}) {
        const id = nextId;
        nextId += 1;
        socket.send(JSON.stringify({ id, method, params }));
        return new Promise((resolveCommand, rejectCommand) => pending.set(id, { resolve: resolveCommand, reject: rejectCommand }));
      },
      close() { socket.close(); },
    }));
    socket.addEventListener("error", reject);
  });
}

async function evaluate(client, expression) {
  const result = await client.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw new Error(`Browser evaluation failed: ${result.exceptionDetails.text}`);
  return result.result.value;
}

async function shot(client, name) {
  await sleep(250);
  const result = await client.send("Page.captureScreenshot", { format: "jpeg", quality: 82 });
  writeFileSync(`${OUT}/${name}.jpg`, Buffer.from(result.data, "base64"));
  console.log(`${name}.jpg`);
}

async function scrollTo(client, selector) {
  await evaluate(client, `document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:'start',behavior:'instant'}); true`);
  await sleep(200);
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  rmSync("/tmp/dayfive-screenshot-profile", { recursive: true, force: true });
  const server = spawn("python3", ["-m", "http.server", String(HTTP_PORT), "--directory", "static"], { stdio: "ignore" });
  const chrome = spawn(CHROME, [
    "--headless",
    "--disable-gpu",
    "--no-first-run",
    "--no-default-browser-check",
    `--remote-debugging-port=${CDP_PORT}`,
    "--user-data-dir=/tmp/dayfive-screenshot-profile",
    "--window-size=390,844",
    "about:blank",
  ], { stdio: "ignore" });

  let client;
  try {
    const target = await cdpTarget();
    client = await connect(target.webSocketDebuggerUrl);
    await client.send("Page.enable");
    await client.send("Runtime.enable");
    await client.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await client.send("Page.navigate", { url: `http://127.0.0.1:${HTTP_PORT}/index.html` });
    await waitFor(() => evaluate(client, "document.readyState === 'complete' && document.querySelector('#moduleStatus').hidden"), "page load");
    await evaluate(client, "window.scrollTo(0,0); true");
    await shot(client, "01-street-hero-mobile");

    await scrollTo(client, "#planner");
    await shot(client, "02-plan-builder");

    await evaluate(client, "document.querySelector('#runButton').click(); true");
    await waitFor(() => evaluate(client, "!document.querySelector('#printButton').disabled"), "simulation", 15000);
    await scrollTo(client, "#deltaCard");
    await shot(client, "03-paired-ab-delta");

    await evaluate(client, `(() => {
      const scrub = document.querySelector('#dayScrub');
      scrub.value = scrub.max;
      scrub.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    })()`);
    await scrollTo(client, "#streetTitle");
    await shot(client, "04-day-five-street");

    await scrollTo(client, "#failureTitle");
    await shot(client, "05-failure-weakest-link");

    await evaluate(client, "document.querySelector('[data-apply-weakest]')?.click(); true");
    await waitFor(() => evaluate(client, "document.querySelector('#weakestLink').textContent.includes('After the suggested change')"), "weakest-link rerun", 10000);
    await scrollTo(client, "#failureTitle");
    await shot(client, "06-weakest-link-delta");

    await evaluate(client, "document.querySelector('#replayButton').click(); true");
    await waitFor(() => evaluate(client, "document.querySelector('#replayPanel').textContent.includes('Coldest day 2022-12-16')"), "replay", 15000);
    await scrollTo(client, "#replay");
    await shot(client, "07-december-2022-replay");

    await scrollTo(client, "#honesty");
    await shot(client, "08-honesty-panel");

    await evaluate(client, "document.querySelector('#textSizeToggle').click(); window.scrollTo(0,0); true");
    await shot(client, "09-large-text");
    await evaluate(client, "document.querySelector('#textSizeToggle').click(); true");

    await evaluate(client, `(() => {
      document.querySelector('#postcodeInput').value = 'EN4 8TN';
      document.querySelector('#postcodeForm').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      return true;
    })()`);
    await waitFor(() => evaluate(client, "document.querySelector('#weatherPanel').textContent.includes('Forecast weather')"), "live weather", 20000);
    await waitFor(() => evaluate(client, "document.querySelector('#statusMessage').textContent.includes('Results ready')"), "live simulation", 15000);
    await scrollTo(client, "#weatherPanel");
    await shot(client, "10-live-postcode-context");

    await evaluate(client, "document.querySelector('#backToSample').click(); true");
    await waitFor(() => evaluate(client, "document.querySelectorAll('#printRows tr').length === 12"), "return to sample", 15000);
    await client.send("Emulation.setDeviceMetricsOverride", { width: 794, height: 1123, deviceScaleFactor: 1, mobile: false });
    await client.send("Emulation.setEmulatedMedia", { media: "print" });
    await evaluate(client, "window.scrollTo(0,0); true");
    await shot(client, "11-print-fridge-calendar");
  } finally {
    if (client) client.close();
    chrome.kill("SIGTERM");
    server.kill("SIGTERM");
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
