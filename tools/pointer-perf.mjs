import { spawn } from "node:child_process";
import { rmSync } from "node:fs";

const HTTP_PORT = 8127;
const CDP_PORT = 9227;
const CHROME = process.env.CHROME_BIN || "google-chrome";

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
    await sleep(80);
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

async function main() {
  rmSync("/tmp/dayfive-pointer-perf-profile", { recursive: true, force: true });
  const server = spawn(process.execPath, ["tools/serve-static-gzip.mjs", String(HTTP_PORT), "static"], { stdio: "ignore" });
  const chrome = spawn(CHROME, [
    "--headless",
    "--disable-gpu",
    "--no-first-run",
    "--no-default-browser-check",
    `--remote-debugging-port=${CDP_PORT}`,
    "--user-data-dir=/tmp/dayfive-pointer-perf-profile",
    "--window-size=360,800",
    "about:blank",
  ], { stdio: "ignore" });
  let client;
  try {
    const target = await cdpTarget();
    client = await connect(target.webSocketDebuggerUrl);
    await client.send("Page.enable");
    await client.send("Runtime.enable");
    await client.send("Network.enable");
    await client.send("Emulation.setDeviceMetricsOverride", { width: 360, height: 800, deviceScaleFactor: 1, mobile: true });
    if (process.env.THROTTLED === "1") {
      await client.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 75000 });
      await client.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    }
    const navigationStarted = performance.now();
    await client.send("Page.navigate", { url: `http://127.0.0.1:${HTTP_PORT}/index.html` });
    await waitFor(() => evaluate(client, "document.readyState === 'complete' && !document.querySelector('#runButton').disabled"), "page load");
    await waitFor(() => evaluate(client, "document.querySelector('#moduleStatus').hidden === true"), "module load");
    const loadToStreetMs = performance.now() - navigationStarted;
    await evaluate(client, "document.querySelector('#runButton').click(); true");
    await waitFor(() => evaluate(client, "!document.querySelector('#printButton').disabled && !document.querySelector('#results').hidden"), "simulation results", 15000);
    const pointerJudgePathMs = performance.now() - navigationStarted;
    const details = await evaluate(client, `({
      simulationMs: window.__simulationMs,
      parallelSimulation: window.__parallelSimulation,
      scrollWidth: document.documentElement.scrollWidth,
      width: document.documentElement.clientWidth
    })`);
    console.log(JSON.stringify({ status: "PASS", loadToStreetMs: Math.round(loadToStreetMs), pointerJudgePathMs: Math.round(pointerJudgePathMs), ...details }, null, 2));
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
