import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../static/index.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../static/styles.css", import.meta.url), "utf8");
const dayfive = readFileSync(new URL("../static/js/ui/dayfive.js", import.meta.url), "utf8");

test("keyboard journey landmarks and canvas text alternative are present", () => {
  assert.match(html, /<a class="skip-link" href="#main">/);
  assert.match(html, /<canvas id="streetCanvas" aria-describedby="canvasAlt legendText">/);
  assert.match(html, /id="canvasAlt"/);
  assert.match(html, /id="legendText"/);
  assert.match(html, /id="stateText"/);
  assert.match(html, /id="stateLive" class="sr-only" role="status" aria-live="polite"/);
});

test("large-text toggle is a persistent pressed control", () => {
  assert.match(html, /id="textSizeToggle"[^>]*aria-pressed="false"/);
  assert.match(dayfive, /localStorage\.setItem\("dayfive-large-text"/);
  assert.match(dayfive, /document\.documentElement\.classList\.toggle\("large-text"/);
  assert.match(css, /html\.large-text/);
});

test("visible focus, reduced motion, and minimum tap-target rules are in CSS", () => {
  assert.match(css, /:focus-visible/);
  assert.match(css, /outline: 3px solid var\(--focus\)/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /min-height: 44px/);
});

test("mobile results are stacked and the delta remains sticky", () => {
  assert.match(css, /\.delta-card \{[\s\S]*position: sticky/);
  assert.match(css, /\.results-table td::before/);
  assert.match(css, /content: attr\(data-label\)/);
});

test("service worker caches only same-origin app-shell assets", () => {
  const sw = readFileSync(new URL("../static/sw.js", import.meta.url), "utf8");
  assert.match(sw, /dayfive-shell-2026-12-11-redesign12/);
  assert.match(sw, /url\.origin !== self\.location\.origin/);
  assert.doesNotMatch(sw, /open-meteo|postcodes\.io|ukhsa-dashboard/);
  assert.match(sw, /url\.pathname\.startsWith\("\/api\/"\)/);
});


test("print rendering includes a thaw cutoff honesty note hook", () => {
  const source = readFileSync(new URL("../static/js/ui/dayfive.js", import.meta.url), "utf8");
  assert.match(source, /stop new escalation after the thaw day/);
  assert.match(source, /never for 999, NHS 111, or 105/);
  assert.match(source, /not an observed thaw/);
  assert.match(source, /If it is still before the cutoff and/);
  assert.match(source, /reply before the cutoff still arranges the visit/);
});


test("extra check-ins are rendered as editable controls rather than hidden state", () => {
  const source = readFileSync(new URL("../static/js/ui/dayfive.js", import.meta.url), "utf8");
  const html = readFileSync(new URL("../static/index.html", import.meta.url), "utf8");
  assert.match(html, /id="extraCheckIns"/);
  assert.match(source, /data-extra-hour/);
  assert.match(source, /data-remove-extra/);
  assert.match(source, /extraCheckIns\.addEventListener\("click"/);
  assert.match(source, /data-added-by-suggestion/);
  assert.doesNotMatch(source, /hiddenCheckIns/);
});


test("hidden attribute wins over display and shell leaves room for provenance dock", () => {
  const css = readFileSync(new URL("../static/styles.css", import.meta.url), "utf8");
  assert.match(css, /\[hidden\]\s*\{\s*display: none !important/);
  assert.match(css, /padding: 1rem 1rem 4\.5rem/);
  assert.match(css, /padding: 0\.7rem 0\.7rem 4\.5rem/);
});


test("self-hosted redesign fonts are local offline assets", () => {
  const sw = readFileSync(new URL("../static/sw.js", import.meta.url), "utf8");
  assert.match(css, /font-family: "Geist Sans"/);
  assert.match(css, /font-family: "Geist Mono"/);
  assert.match(css, /font-family: "Doto"/);
  assert.doesNotMatch(css + html, /fonts\.googleapis|fonts\.gstatic/);
  assert.match(sw, /\.\/fonts\/doto-latin-700-normal\.woff2/);
  assert.match(sw, /\.\/fonts\/geist-sans-latin-600-normal\.woff2/);
});


test("reduced motion receives a static final frame and count-ups are presentation-only", () => {
  assert.match(dayfive, /reducedMotion \? Number\(elements\.dayScrub\.max\) : 0/);
  assert.match(dayfive, /if \(!element \|\| reducedMotion\) return/);
  assert.match(dayfive, /delta-number/);
});

test("redesign palette excludes gradients and purple outside the permitted hero aura", () => {
  assert.doesNotMatch(css, /linear-gradient|purple|violet|rebeccapurple/i);
  const radialCount = (css.match(/radial-gradient/g) || []).length;
  assert.equal(radialCount, 1);
  assert.match(css, /#F59E0B/);
  assert.match(css, /#D71921/);
});
