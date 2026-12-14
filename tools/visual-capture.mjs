import { spawn } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import { chromium } from "playwright";

const HTTP_PORT = Number(process.env.VISUAL_PORT || 8140);
const OUT_DIR = process.argv[2] || "docs/screenshots/audit-current";
const WIDTHS = [1440, 1024, 768, 390];
const CHROME = process.env.CHROME_BIN || "/home/ubuntu/.local/bin/google-chrome";

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function heightFor(width) {
  if (width === 1440) return 900;
  if (width === 1024) return 768;
  if (width === 768) return 1024;
  return 844;
}

async function waitServer() {
  const started = Date.now();
  while (Date.now() - started < 8000) {
    try {
      const response = await fetch(`http://127.0.0.1:${HTTP_PORT}/index.html`);
      if (response.ok) return;
    } catch {}
    await sleep(100);
  }
  throw new Error("static server did not start");
}

async function scrollSection(page, selector) {
  await page.evaluate((target) => {
    const element = document.querySelector(target);
    if (!element) return;
    const navHeight = document.querySelector(".site-header")?.getBoundingClientRect().height || 0;
    const computedMargin = Number.parseFloat(window.getComputedStyle(element).scrollMarginTop) || 0;
    const top = element.getBoundingClientRect().top + window.scrollY - Math.max(navHeight + 2, computedMargin);
    const root = document.documentElement;
    const previousBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    window.scrollTo(0, Math.max(0, top));
    root.style.scrollBehavior = previousBehavior;
  }, selector);
}

async function shoot(page, path) {
  await page.screenshot({ path, fullPage: false });
  console.log(path);
}

async function captureWidth(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: heightFor(width) } });
  page.on("pageerror", (error) => console.error(`pageerror ${width}: ${error.message}`));
  await page.goto(`http://127.0.0.1:${HTTP_PORT}/index.html`, { waitUntil: "networkidle" });
  await page.locator("#moduleStatus").waitFor({ state: "hidden", timeout: 10000 });
  await page.locator("#streetCanvas").waitFor({ state: "visible", timeout: 10000 });
  await sleep(2300);
  const tag = `${width}px`;
  await shoot(page, `${OUT_DIR}/01-landing-${tag}.png`);

  await page.locator(".hero-cta").click();
  await sleep(300);
  await scrollSection(page, "#planner");
  await sleep(100);
  await shoot(page, `${OUT_DIR}/02-planner-${tag}.png`);

  await page.selectOption("#eveningChannel", "text");
  await page.selectOption("#escalationDelay", "4");
  await sleep(180);
  await shoot(page, `${OUT_DIR}/03-plan-feedback-${tag}.png`);
  await page.selectOption("#eveningChannel", "call");
  await page.selectOption("#escalationDelay", "2");
  await sleep(100);

  await page.locator("#runButton").click();
  await sleep(160);
  await shoot(page, `${OUT_DIR}/04-running-${tag}.png`);
  await page.locator("#printButton").waitFor({ state: "visible", timeout: 15000 });
  await page.waitForFunction(() => !document.querySelector("#printButton").disabled && !document.querySelector("#results").hidden, null, { timeout: 15000 });
  await sleep(300);
  await scrollSection(page, "#results");
  await sleep(200);
  await shoot(page, `${OUT_DIR}/05-results-${tag}.png`);

  await scrollSection(page, "#stopStreetCanvas");
  await sleep(200);
  await shoot(page, `${OUT_DIR}/06-paired-streets-${tag}.png`);

  await scrollSection(page, "#failureTitle");
  await sleep(200);
  await shoot(page, `${OUT_DIR}/07-failure-modes-${tag}.png`);

  await scrollSection(page, "#live");
  await sleep(200);
  await shoot(page, `${OUT_DIR}/08-live-${tag}.png`);

  await scrollSection(page, "#replay");
  await sleep(200);
  await shoot(page, `${OUT_DIR}/09-replay-${tag}.png`);

  await scrollSection(page, "#honesty");
  await sleep(200);
  await shoot(page, `${OUT_DIR}/10-honesty-${tag}.png`);

  await page.locator("#textSizeToggle").click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await sleep(250);
  await shoot(page, `${OUT_DIR}/11-large-text-${tag}.png`);
  await page.locator("#textSizeToggle").click();

  await page.emulateMedia({ media: "print" });
  await page.evaluate(() => {
    document.querySelector("#printCalendar").style.display = "block";
    document.querySelector("main").style.display = "none";
    window.scrollTo(0, 0);
  });
  await sleep(150);
  await shoot(page, `${OUT_DIR}/12-print-${tag}.png`);
  await page.close();
}

async function main() {
  rmSync(OUT_DIR, { recursive: true, force: true });
  mkdirSync(OUT_DIR, { recursive: true });
  const server = spawn(process.execPath, ["tools/serve-static-gzip.mjs", String(HTTP_PORT), "static"], { stdio: "ignore" });
  let browser;
  try {
    await waitServer();
    browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] });
    for (const width of WIDTHS) {
      await captureWidth(browser, width);
    }
  } finally {
    if (browser) await browser.close();
    server.kill("SIGTERM");
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
