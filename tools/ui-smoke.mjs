import { spawn } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";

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

async function pressKey(client, key, code, keyCode) {
  await client.send("Input.dispatchKeyEvent", { type: "keyDown", key, code, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode, text: key === "Enter" ? "\r" : undefined });
  await client.send("Input.dispatchKeyEvent", { type: "keyUp", key, code, windowsVirtualKeyCode: keyCode });
}

async function main() {
  rmSync("/tmp/dayfive-ui-smoke-profile", { recursive: true, force: true });
  const failures = [];
  const server = spawn(process.execPath, ["tools/serve-static-gzip.mjs", String(HTTP_PORT), "static"], { stdio: "ignore" });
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
    await client.send("Emulation.setEmulatedMedia", {
      features: [{ name: "prefers-reduced-motion", value: "reduce" }],
    });
    await client.send("Page.addScriptToEvaluateOnNewDocument", {
      source: `window.__errors = [];
        window.addEventListener('error', (event) => window.__errors.push(event.message || 'window error'));
        window.addEventListener('unhandledrejection', (event) => window.__errors.push(String(event.reason || 'unhandled rejection')));`,
    });
    if (process.env.THROTTLED === "1") {
      await client.send("Network.emulateNetworkConditions", {
        offline: false,
        latency: 150,
        downloadThroughput: 200000,
        uploadThroughput: 75000,
      });
      await client.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    }
    const navigationStarted = performance.now();
    await client.send("Page.navigate", { url: `http://127.0.0.1:${HTTP_PORT}/index.html` });
    await waitFor(() => evaluate(client, "document.readyState === 'complete' && !document.querySelector('#runButton').disabled"), "page load");
    await waitFor(() => evaluate(client, "document.querySelector('#moduleStatus').hidden === true"), "module load");
    const streetVisibleMs = performance.now() - navigationStarted;
    await waitFor(() => evaluate(client, "navigator.serviceWorker ? navigator.serviceWorker.ready.then(() => true) : false"), "service worker ready", 12000);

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
    const keyboardFocus = [];
    for (let index = 0; index < 35; index += 1) {
      await pressKey(client, "Tab", "Tab", 9);
      const active = await evaluate(client, "document.activeElement ? (document.activeElement.id || document.activeElement.textContent.trim() || document.activeElement.tagName) : ''");
      keyboardFocus.push(active);
      if (active === "runButton") break;
    }
    const focusableOrder = await evaluate(client, `[...document.querySelectorAll('a[href], button, input, select')]
      .filter((element) => !element.disabled && element.getClientRects().length > 0)
      .map((element) => element.id || element.textContent.trim() || element.tagName)`);
    if (!focusableOrder.includes("postcodeInput")) failures.push("postcode input is not in the keyboard focus order");
    if (!keyboardFocus.includes("morningHour")) failures.push("keyboard journey did not reach plan controls");
    if (focusableOrder.indexOf("runButton") < focusableOrder.indexOf("morningHour")) failures.push("run button appears before plan controls in focus order");
    if (focusableOrder.indexOf("runButton") > focusableOrder.indexOf("postcodeInput")) failures.push("core planner no longer precedes optional live postcode mode");
    if (keyboardFocus.at(-1) !== "runButton") failures.push(`keyboard journey did not reach run button: ${keyboardFocus.join(" > ")}`);
    else await pressKey(client, "Enter", "Enter", 13);
    await waitFor(() => evaluate(client, "!document.querySelector('#printButton').disabled && !document.querySelector('#results').hidden"), "offline simulation results", 12000);
    const initialResultFrame = await evaluate(client, `document.querySelector('#dayOutput').value`);
    await evaluate(client, "document.querySelector('#playPause').click(); true");
    const playbackRestartFrame = await evaluate(client, `document.querySelector('#dayOutput').value`);
    await evaluate(client, "document.querySelector('#playPause').click(); true");
    await evaluate(client, `(() => {
      const scrub = document.querySelector('#dayScrub');
      scrub.value = '7';
      scrub.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    })()`);

    const judgePathMs = performance.now() - navigationStarted;
    const printPdf = await client.send("Page.printToPDF", { printBackground: true, preferCSSPageSize: true });
    const pdfText = Buffer.from(printPdf.data, "base64").toString("latin1");
    const printPages = (pdfText.match(/\/Type\s*\/Page(?!s)/g) || []).length;

    const after = await evaluate(client, `({
      width: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
      rows: document.querySelectorAll('#abRows tr').length,
      timelineDays: document.querySelectorAll('.timeline-day').length,
      failureModes: document.querySelectorAll('#failureList li').length,
      printRows: document.querySelectorAll('#printRows tr').length,
      dayText: document.querySelector('#dayOutput').value,
      abCanvasWidths: [...document.querySelectorAll('#stopStreetCanvas,#continueStreetCanvas')].map((canvas) => canvas.width),
      stopCanvasAlt: document.querySelector('#stopCanvasAlt').textContent,
      continueCanvasAlt: document.querySelector('#continueCanvasAlt').textContent,
      stateText: document.querySelector('#stateText').textContent,
      delta: document.querySelector('#deltaCard').textContent,
      parallelSimulation: window.__parallelSimulation,
      simulationMs: window.__simulationMs,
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

    await evaluate(client, "document.querySelector('#textSizeToggle').click(); true");
    await client.send("Page.navigate", { url: `http://127.0.0.1:${HTTP_PORT}/index.html` });
    await waitFor(() => evaluate(client, "document.readyState === 'complete' && document.querySelector('#moduleStatus').hidden === true"), "offline service-worker reload", 12000);
    const offlineReload = await evaluate(client, `({
      controlled: Boolean(navigator.serviceWorker.controller),
      streetCanvas: Boolean(document.querySelector('#streetCanvas')),
      moduleHidden: document.querySelector('#moduleStatus').hidden,
      reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      textToggle: document.querySelector('#textSizeToggle').getAttribute('aria-pressed'),
      errors: window.__errors || []
    })`);

    const external = before.resources.filter((name) => !name.startsWith(`http://127.0.0.1:${HTTP_PORT}/`) && !name.startsWith(`http://localhost:${HTTP_PORT}/`));
    if (before.scrollWidth > before.width) failures.push(`horizontal scroll before run: ${before.scrollWidth}px > ${before.width}px`);
    if (after.scrollWidth > after.width) failures.push(`horizontal scroll after run: ${after.scrollWidth}px > ${after.width}px`);
    if (after.rows !== 2) failures.push(`expected 2 A/B rows, got ${after.rows}`);
    if (after.timelineDays !== 12) failures.push(`expected 12 timeline days, got ${after.timelineDays}`);
    if (after.failureModes < 5) failures.push(`expected at least 5 failure modes, got ${after.failureModes}`);
    if (after.printRows !== 12) failures.push(`expected 12 print rows, got ${after.printRows}`);
    if (!initialResultFrame.includes("Day 11")) failures.push(`reduced-motion initial frame should be the static final frame: ${initialResultFrame}`);
    if (!playbackRestartFrame.includes("Day 0")) failures.push(`play should restart from the final reduced-motion frame, got: ${playbackRestartFrame}`);
    if (!after.dayText.includes("Day 7")) failures.push(`day scrub did not land on Day 7: ${after.dayText}`);
    if (after.abCanvasWidths.some((width) => width < 100)) failures.push(`paired comparison canvases did not size after reveal: ${after.abCanvasWidths.join(",")}`);
    if (!after.stopCanvasAlt.includes("Day 7") || !after.stopCanvasAlt.includes("when checking stops at the thaw")) failures.push(`stop canvas description did not update: ${after.stopCanvasAlt}`);
    if (!after.continueCanvasAlt.includes("Day 7") || !after.continueCanvasAlt.includes("when checking continues to Day Five")) failures.push(`continue canvas description did not update: ${after.continueCanvasAlt}`);
    if (!after.delta.includes("fewer left unvisited")) failures.push("A/B delta card missing");
    if (printPages !== 1) failures.push(`print calendar should fit one A4 page, got ${printPages || "unknown"} pages`);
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
    if (!offlineReload.controlled) failures.push("offline reload was not controlled by the service worker");
    if (!offlineReload.streetCanvas || !offlineReload.moduleHidden) failures.push("offline reload did not restore the app shell");
    if (!offlineReload.reducedMotion) failures.push("reduced-motion media preference was not active");
    if (offlineReload.textToggle !== "true") failures.push(`large-text preference did not persist offline: ${offlineReload.textToggle}`);
    if (offlineReload.errors.length > 0) failures.push(`offline reload errors: ${offlineReload.errors.join("; ")}`);

    console.log(JSON.stringify({
      status: failures.length ? "FAIL" : "PASS",
      viewport: `${before.width}px wide`,
      horizontalScroll: `${after.scrollWidth}px scrollWidth vs ${after.width}px clientWidth`,
      loadToStreetMs: Math.round(streetVisibleMs),
      judgePathMs: Math.round(judgePathMs),
      navigationLoadEventMs: Math.round(before.loadMs),
      externalResources: external,
      offlineJourney: {
        abRows: after.rows,
        timelineDays: after.timelineDays,
        printRows: after.printRows,
        printPages,
        keyboardFocus,
        dayText: after.dayText,
        reducedMotionInitialFrame: initialResultFrame,
        playbackRestartFrame,
        abCanvasWidths: after.abCanvasWidths,
        parallelSimulation: after.parallelSimulation,
        simulationMs: after.simulationMs,
        stateText: after.stateText,
      },
      replay: {
        timelineDays: replay.timelineDays,
        printRows: replay.printRows,
        hasWeakestLink: replay.weakest.includes("Weakest link"),
        improvementShown: improvement.text.includes("After the suggested change"),
      },
      offlineReload: {
        controlled: offlineReload.controlled,
        moduleHidden: offlineReload.moduleHidden,
        reducedMotion: offlineReload.reducedMotion,
        largeTextPressed: offlineReload.textToggle,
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
