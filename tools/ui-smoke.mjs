import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";

const HTTP_PORT = 8124;
const CDP_PORT = 9224;
const CHROME = process.env.CHROME_BIN || "google-chrome";

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitFor(check, description, timeoutMs = 8000) {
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
  await waitFor(async () => {
    const response = await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`);
    return response.ok;
  }, "Chrome CDP");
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
    socket.addEventListener("open", () => {
      resolve({
        send(method, params = {}) {
          const id = nextId;
          nextId += 1;
          socket.send(JSON.stringify({ id, method, params }));
          return new Promise((resolveCommand, rejectCommand) => {
            pending.set(id, { resolve: resolveCommand, reject: rejectCommand });
          });
        },
        close() {
          socket.close();
        },
      });
    });
    socket.addEventListener("error", reject);
  });
}

async function evaluate(client, expression) {
  const result = await client.send("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (result.exceptionDetails) {
    throw new Error(`Browser evaluation failed: ${result.exceptionDetails.text}`);
  }
  return result.result.value;
}

async function main() {
  const server = spawn("python3", ["-m", "http.server", String(HTTP_PORT), "--directory", "static"], { stdio: "ignore" });
  const chrome = spawn(CHROME, [
    "--headless",
    "--disable-gpu",
    "--no-first-run",
    "--no-default-browser-check",
    `--remote-debugging-port=${CDP_PORT}`,
    "--user-data-dir=/tmp/dayfive-ui-smoke-profile",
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
    await client.send("Emulation.setDeviceMetricsOverride", {
      width: 360,
      height: 800,
      deviceScaleFactor: 1,
      mobile: true,
    });
    await client.send("Page.navigate", { url: `http://127.0.0.1:${HTTP_PORT}/index.html` });
    await waitFor(() => evaluate(client, "document.readyState === 'complete' && !document.querySelector('#runButton').disabled"), "page load");
    await waitFor(() => evaluate(client, "document.querySelector('#moduleStatus').hidden === true"), "module load");

    await client.send("Network.emulateNetworkConditions", {
      offline: true,
      latency: 0,
      downloadThroughput: -1,
      uploadThroughput: -1,
    });

    const before = await evaluate(client, `({
      width: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
      resources: performance.getEntriesByType('resource').map((entry) => entry.name),
      loadMs: performance.getEntriesByType('navigation')[0].loadEventEnd
    })`);
    await evaluate(client, "document.querySelector('#runButton').click(); true");
    await waitFor(() => evaluate(client, "!document.querySelector('#printButton').disabled && !document.querySelector('#results').hidden"), "offline simulation results", 12000);
    await evaluate(client, `(() => {
      const scrub = document.querySelector('#dayScrub');
      scrub.value = '7';
      scrub.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    })()`);

    const after = await evaluate(client, `({
      width: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
      rows: document.querySelectorAll('#abRows tr').length,
      timelineDays: document.querySelectorAll('.timeline-day').length,
      failureModes: document.querySelectorAll('#failureList li').length,
      printRows: document.querySelectorAll('#printRows tr').length,
      dayText: document.querySelector('#dayOutput').value,
      stateText: document.querySelector('#stateText').textContent,
      delta: document.querySelector('#deltaCard').textContent,
      errors: window.__errors || []
    })`);

    const shot = await client.send("Page.captureScreenshot", { format: "png" });
    writeFileSync("/tmp/dayfive-mobile-results.png", Buffer.from(shot.data, "base64"));

    await evaluate(client, "document.querySelector('#replayButton').click(); true");
    await waitFor(() => evaluate(client, "document.querySelector('#replayPanel').textContent.includes('Coldest day 2022-12-16')"), "offline replay results", 12000);
    const replay = await evaluate(client, `({
      replayText: document.querySelector('#replayPanel').textContent,
      timelineDays: document.querySelectorAll('.timeline-day').length,
      printRows: document.querySelectorAll('#printRows tr').length,
      weakest: document.querySelector('#weakestLink').textContent,
      errors: window.__errors || []
    })`);
    await evaluate(client, "document.querySelector('[data-apply-weakest]').click(); true");
    await waitFor(() => evaluate(client, "document.querySelector('#weakestLink').textContent.includes('After the suggested change')"), "weakest-link rerun", 12000);
    const improvement = await evaluate(client, `({
      text: document.querySelector('#weakestLink').textContent,
      errors: window.__errors || []
    })`);

    const external = before.resources.filter((name) => !name.startsWith(`http://127.0.0.1:${HTTP_PORT}/`) && !name.startsWith(`http://localhost:${HTTP_PORT}/`));
    const failures = [];
    if (before.scrollWidth > before.width) failures.push(`horizontal scroll before run: ${before.scrollWidth}px > ${before.width}px`);
    if (after.scrollWidth > after.width) failures.push(`horizontal scroll after run: ${after.scrollWidth}px > ${after.width}px`);
    if (after.rows !== 2) failures.push(`expected 2 A/B rows, got ${after.rows}`);
    if (after.timelineDays !== 12) failures.push(`expected 12 timeline days, got ${after.timelineDays}`);
    if (after.failureModes < 5) failures.push(`expected at least 5 failure modes, got ${after.failureModes}`);
    if (after.printRows !== 12) failures.push(`expected 12 print rows, got ${after.printRows}`);
    if (!after.dayText.includes("Day 7")) failures.push(`day scrub did not land on Day 7: ${after.dayText}`);
    if (!after.delta.includes("fewer left unvisited")) failures.push("A/B delta card missing");
    if (external.length > 0) failures.push(`external resources loaded: ${external.join(", ")}`);
    if (after.errors.length > 0) failures.push(`browser errors: ${after.errors.join("; ")}`);
    if (replay.timelineDays !== 21) failures.push(`expected 21 replay timeline days, got ${replay.timelineDays}`);
    if (replay.printRows !== 21) failures.push(`expected 21 replay print rows, got ${replay.printRows}`);
    if (!replay.replayText.includes("ERA5 reanalysis")) failures.push("replay panel missing reconstructed-weather label");
    if (!replay.replayText.includes("modelled peak need 2022-12-20")) failures.push("replay panel missing modelled peak need");
    if (!replay.replayText.includes("NHS England")) failures.push("replay panel missing documented-window citation");
    if (!replay.weakest.includes("Weakest link")) failures.push("weakest-link panel missing");
    if (replay.errors.length > 0) failures.push(`browser replay errors: ${replay.errors.join("; ")}`);
    if (!improvement.text.includes("After the suggested change")) failures.push("weakest-link rerun delta missing");
    if (improvement.errors.length > 0) failures.push(`browser improvement errors: ${improvement.errors.join("; ")}`);

    console.log(JSON.stringify({
      status: failures.length ? "FAIL" : "PASS",
      viewport: `${before.width}px wide`,
      horizontalScroll: `${after.scrollWidth}px scrollWidth vs ${after.width}px clientWidth`,
      loadToStreetMs: Math.round(before.loadMs),
      externalResources: external,
      offlineJourney: {
        abRows: after.rows,
        timelineDays: after.timelineDays,
        printRows: after.printRows,
        dayText: after.dayText,
        stateText: after.stateText,
      },
      replay: {
        timelineDays: replay.timelineDays,
        printRows: replay.printRows,
        hasWeakestLink: replay.weakest.includes("Weakest link"),
        improvementShown: improvement.text.includes("After the suggested change"),
      },
      screenshot: "/tmp/dayfive-mobile-results.png",
      failures,
    }, null, 2));
    if (failures.length) process.exitCode = 1;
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
