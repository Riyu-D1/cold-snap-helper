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
  await sleep(280);
  const result = await client.send("Page.captureScreenshot", { format: "jpeg", quality: 86 });
  writeFileSync(`${OUT}/${name}.jpg`, Buffer.from(result.data, "base64"));
  console.log(`${name}.jpg`);
}

async function scrollTo(client, selector) {
  await evaluate(client, `document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:'start',behavior:'instant'}); true`);
  await sleep(240);
}

async function setViewport(client, viewport) {
  await client.send("Emulation.setDeviceMetricsOverride", {
    width: viewport.width,
    height: viewport.height,
    deviceScaleFactor: 1,
    mobile: viewport.mobile,
  });
  await sleep(180);
}

async function freshLoad(client) {
  await client.send("Page.navigate", { url: `http://127.0.0.1:${HTTP_PORT}/index.html?shot=${Date.now()}` });
  await waitFor(() => evaluate(client, "document.readyState === 'complete' && document.querySelector('#moduleStatus').hidden"), "page load");
  await waitFor(() => evaluate(client, "document.fonts ? document.fonts.ready.then(() => true) : true"), "font load");
  await evaluate(client, "window.scrollTo(0,0); true");
}

async function runSimulation(client) {
  await evaluate(client, "document.querySelector('#runButton').click(); true");
  await waitFor(() => evaluate(client, "!document.querySelector('#printButton').disabled"), "simulation", 15000);
  await sleep(700);
}

async function captureFlow(client, viewport) {
  const suffix = viewport.name;
  await setViewport(client, viewport);
  await freshLoad(client);
  await shot(client, `01-hero-${suffix}`);

  await scrollTo(client, "#planner");
  await shot(client, `02-plan-builder-${suffix}`);

  await evaluate(client, "document.querySelector('#runButton').click(); true");
  await sleep(260);
  await scrollTo(client, "#resultsTitle");
  await shot(client, `03-simulation-run-${suffix}`);
  await waitFor(() => evaluate(client, "!document.querySelector('#printButton').disabled"), "simulation", 15000);
  await sleep(720);

  await evaluate(client, `(() => {
    const scrub = document.querySelector('#dayScrub');
    scrub.value = scrub.max;
    scrub.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`);
  await scrollTo(client, "#resultsTitle");
  await shot(client, `04-results-ab-streets-${suffix}`);

  await scrollTo(client, "#deltaCard");
  await shot(client, `05-paired-ab-delta-${suffix}`);

  await scrollTo(client, "#streetTitle");
  await shot(client, `06-day-five-street-${suffix}`);

  await scrollTo(client, "#failureTitle");
  await shot(client, `07-failure-weakest-link-${suffix}`);

  await evaluate(client, "document.querySelector('[data-apply-weakest]')?.click(); true");
  await waitFor(() => evaluate(client, "document.querySelector('#weakestLink').textContent.includes('After the suggested change')"), "weakest-link rerun", 10000);
  await sleep(700);
  await scrollTo(client, "#failureTitle");
  await shot(client, `08-weakest-link-delta-${suffix}`);

  await evaluate(client, "document.querySelector('#replayButton').click(); true");
  await waitFor(() => evaluate(client, "document.querySelector('#replayPanel').textContent.includes('Coldest day 2022-12-16')"), "replay", 15000);
  await sleep(700);
  await scrollTo(client, "#replay");
  await shot(client, `09-december-2022-replay-${suffix}`);

  await scrollTo(client, "#honesty");
  await shot(client, `10-honesty-panel-${suffix}`);

  await evaluate(client, `(() => {
    document.querySelector('#postcodeInput').value = 'EN4 8TN';
    document.querySelector('#postcodeForm').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    return true;
  })()`);
  const liveLoaded = await waitFor(() => evaluate(client, "document.querySelector('#weatherPanel').textContent.includes('Forecast weather')"), "live weather", 20000).then(() => true).catch(() => false);
  if (liveLoaded) {
    await waitFor(() => evaluate(client, "document.querySelector('#statusMessage').textContent.includes('Results ready')"), "live simulation", 15000).catch(() => false);
  }
  await scrollTo(client, "#live");
  await shot(client, `11-live-postcode-context-${suffix}`);

  await evaluate(client, "document.querySelector('#textSizeToggle').click(); window.scrollTo(0,0); true");
  await shot(client, `12-large-text-${suffix}`);
  await evaluate(client, "document.querySelector('#textSizeToggle').click(); true");

  await evaluate(client, "document.querySelector('#backToSample').click(); true").catch(() => {});
  await waitFor(() => evaluate(client, "document.querySelectorAll('#printRows tr').length === 12"), "sample print rows", 15000).catch(() => false);
  await client.send("Emulation.setEmulatedMedia", { media: "print" });
  await evaluate(client, "window.scrollTo(0,0); true");
  await shot(client, `13-print-fridge-calendar-${suffix}`);
  await client.send("Emulation.setEmulatedMedia", { media: "screen" });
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
    "--window-size=1440,1100",
    "about:blank",
  ], { stdio: "ignore" });

  let client;
  try {
    const target = await cdpTarget();
    client = await connect(target.webSocketDebuggerUrl);
    await client.send("Page.enable");
    await client.send("Runtime.enable");
    await captureFlow(client, { name: "desktop", width: 1440, height: 1000, mobile: false });
    await captureFlow(client, { name: "mobile", width: 400, height: 844, mobile: true });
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
