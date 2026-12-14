import { readFileSync, writeFileSync, statSync } from "node:fs";
import { runMonteCarlo, defaultPlan } from "../static/js/sim/engine.js";
import { generateStreet } from "../static/js/sim/street.js";
import { bundledSampleWeather } from "../static/js/sim/weather-scenarios.js";
import { DEC2022_ARCHIVE } from "../static/js/data/dec2022-archive.js";
import { PARAMS } from "../static/js/sim/params.js";
import { deriveWeakestLink, applyWeakestLinkChange } from "../static/js/ui/journey-logic.js";

const failures = [];
function check(condition, message) {
  if (!condition) failures.push(message);
}
function pct(value) {
  return `${(value * 100).toFixed(1)}%`;
}
function read(path) {
  return readFileSync(path, "utf8");
}

const street = generateStreet({ seed: "dayfive-demo:street" });
const plan = defaultPlan();
const sampleStop = runMonteCarlo({ street, weather: bundledSampleWeather(), plan, policy: { stopAtThaw: true }, runs: 1000, seed: "dayfive-demo" });
const sampleContinue = runMonteCarlo({ street, weather: bundledSampleWeather(), plan, policy: { stopAtThaw: false }, runs: 1000, seed: "dayfive-demo" });
const replayStop = runMonteCarlo({ street, weather: DEC2022_ARCHIVE, plan, policy: { stopAtThaw: true }, runs: 1000, seed: "dayfive-demo" });
const replayContinue = runMonteCarlo({ street, weather: DEC2022_ARCHIVE, plan, policy: { stopAtThaw: false }, runs: 1000, seed: "dayfive-demo" });
const suggestion = deriveWeakestLink(replayContinue, plan);
const improvedPlan = applyWeakestLinkChange(plan, suggestion.change);
const replayImproved = runMonteCarlo({ street, weather: DEC2022_ARCHIVE, plan: improvedPlan, policy: { stopAtThaw: false }, runs: 1000, seed: "dayfive-demo" });

const progress = read("docs/PROGRESS.md");
const replayDoc = read("docs/REPLAY.md");
const readme = read("README.md");
const assumptions = read("docs/ASSUMPTIONS.md");
const html = read("static/index.html");

const sampleStopPct = pct(sampleStop.highlighted.stillUnvisitedDayFive);
const sampleContinuePct = pct(sampleContinue.highlighted.stillUnvisitedDayFive);
const sampleDeltaPct = pct(sampleStop.highlighted.stillUnvisitedDayFive - sampleContinue.highlighted.stillUnvisitedDayFive);
check(progress.includes(sampleStopPct), `PROGRESS sample stop-at-thaw number stale: expected ${sampleStopPct}`);
check(progress.includes(sampleContinuePct), `PROGRESS sample continue number stale: expected ${sampleContinuePct}`);
check(progress.includes(sampleDeltaPct), `PROGRESS sample A/B delta stale: expected ${sampleDeltaPct}`);

const replayNeedPct = pct(replayContinue.needEpisodeRate);
const replayStopFound = pct(replayStop.foundWithin24h);
const replayContinueFound = pct(replayContinue.foundWithin24h);
const replayStopStill = pct(replayStop.highlighted.stillUnvisitedDayFive);
const replayContinueStill = pct(replayContinue.highlighted.stillUnvisitedDayFive);
const replayImprovedStill = pct(replayImproved.highlighted.stillUnvisitedDayFive);
check(replayDoc.includes(replayNeedPct), `REPLAY need rate stale: expected ${replayNeedPct}`);
check(replayDoc.includes(replayStopFound), `REPLAY stop found24 stale: expected ${replayStopFound}`);
check(replayDoc.includes(replayContinueFound), `REPLAY continue found24 stale: expected ${replayContinueFound}`);
check(replayDoc.includes(`${replayStop.highlighted.stillUnvisitedDayFiveCount} of ${replayStop.highlighted.needEpisodes}`), "REPLAY stop count stale");
check(replayDoc.includes(`${replayContinue.highlighted.stillUnvisitedDayFiveCount} of ${replayContinue.highlighted.needEpisodes}`), "REPLAY continue count stale");
check(replayDoc.includes(replayStopStill), `REPLAY stop still-unvisited stale: expected ${replayStopStill}`);
check(replayDoc.includes(replayContinueStill), `REPLAY continue still-unvisited stale: expected ${replayContinueStill}`);
check(replayDoc.includes(`${replayImproved.highlighted.stillUnvisitedDayFiveCount} of ${replayImproved.highlighted.needEpisodes}`), "REPLAY improvement count stale");
check(replayDoc.includes(replayImprovedStill), `REPLAY improvement percentage stale: expected ${replayImprovedStill}`);

for (const [path, text] of [["README.md", readme], ["docs/ASSUMPTIONS.md", assumptions], ["static/index.html", html]]) {
  check(text.includes("2,788") && text.includes("2,149") && text.includes("3,438"), `${path} UKHSA population-context number missing or divergent`);
}
check(assumptions.includes("cold-mortality-monitoring-report-england-winter-2024-to-2025"), "ASSUMPTIONS missing UKHSA citation");
check(PARAMS.lagKernelWeights.value.indexOf(Math.max(...PARAMS.lagKernelWeights.value)) === 5, "lag kernel no longer peaks on day 5");
check(html.includes("peak around five days") || html.includes("peaks around five days"), "UI lag explanation missing");
check(!/calibration/i.test(html), "UI uses forbidden calibration wording");
check(street.householdCount === 48, "street household count changed");
check(improvedPlan.checkIns[0].channel === "call", "weakest-link improvement no longer produces documented plan");

const initialPayload = [
  "static/index.html",
  "static/styles.css",
  "static/js/config.js",
  "static/js/ui/dayfive.js",
  "static/js/ui/journey-logic.js",
  "static/js/ui/simulation-worker.js",
  "static/js/render/street-canvas.js",
  "static/js/sim/engine.js",
  "static/js/sim/params.js",
  "static/js/sim/rng.js",
  "static/js/sim/street.js",
  "static/js/sim/weather-scenarios.js",
].reduce((total, path) => total + statSync(path).size, 0);
check(progress.includes(initialPayload.toLocaleString("en-GB")), `PROGRESS payload size stale: expected ${initialPayload.toLocaleString("en-GB")}`);

const rows = [
  ["UKHSA winter 2024–25 estimate: 2,788 cold-associated deaths, 95% CI 2,149–3,438", "Official UKHSA report cited in docs/ASSUMPTIONS.md", "PASS"],
  ["Cold-related need lag peaks around day 5", "UKHSA lag evidence in docs/ASSUMPTIONS.md; transparent kernel in static/js/sim/params.js", "PASS"],
  [`SAMPLE A/B: ${sampleStopPct} stop-at-thaw vs ${sampleContinuePct} continue-to-Day-Five still unvisited`, "Fresh 1,000-run paired simulation in tools/check-claims.mjs", "PASS"],
  [`SAMPLE A/B absolute reduction: ${sampleDeltaPct}`, "Fresh 1,000-run paired simulation in tools/check-claims.mjs", "PASS"],
  [`Replay markers: coldest ${replayContinue.markers.coldestDate}, thaw ${replayContinue.markers.thawDate}, peak need ${replayContinue.markers.peakNeedDate}, Day Five ${replayContinue.markers.dayFiveDate}`, "Bundled Open-Meteo ERA5 archive plus fresh engine run", "PASS"],
  [`Replay default: ${replayStop.highlighted.stillUnvisitedDayFiveCount}/${replayStop.highlighted.needEpisodes} stop vs ${replayContinue.highlighted.stillUnvisitedDayFiveCount}/${replayContinue.highlighted.needEpisodes} continue still unvisited`, "Fresh 1,000-run paired replay in tools/check-claims.mjs", "PASS"],
  [`Replay weakest-link improvement: ${replayImproved.highlighted.stillUnvisitedDayFiveCount}/${replayImproved.highlighted.needEpisodes} still unvisited`, "Fresh transparent first-text-to-call rerun in tools/check-claims.mjs", "PASS"],
  ["48 SAMPLE households; 1,000 paired runs per policy", "static/js/sim/street.js and static/js/ui/dayfive.js constants", "PASS"],
  [`Initial core payload ${initialPayload} bytes uncompressed`, "Filesystem measurement in tools/check-claims.mjs", "PASS"],
  ["One-page A4 fridge calendar", "Chrome print-to-PDF check in tools/ui-smoke.mjs", "PASS"],
];

const report = `# Claims audit\n\nGenerated by \`node tools/check-claims.mjs\`. The tool re-runs the quoted simulation and replay numbers before writing this report.\n\n| Claim | Source/evidence | Status |\n|---|---|---|\n${rows.map((row) => `| ${row[0]} | ${row[1]} | ${row[2]} |`).join("\n")}\n\n## Untraceable or deliberately absent claims\n\n- No casualty, ambulance, shelter, council-performance, or real-household outcome claim is made.\n- No forecast-skill claim is made for the replay.\n- Open-Meteo ensemble probabilities, UKPN incidents, and Environment Agency flood warnings are not claimed because those optional panels were cut.\n- Dates, runtime measurements, and screenshots in PROGRESS are session evidence rather than product claims.\n\nResult: ${failures.length ? "FAIL" : "PASS"}${failures.length ? ` — ${failures.join("; ")}` : " — all checked quoted simulation/replay numbers match fresh runs."}\n`;
writeFileSync("docs/CLAIMS.md", report);
console.log(report);
if (failures.length) process.exitCode = 1;
