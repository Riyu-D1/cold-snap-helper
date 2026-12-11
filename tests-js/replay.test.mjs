import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DEC2022_ARCHIVE } from "../static/js/data/dec2022-archive.js";
import { validateWeather } from "../static/js/sim/weather-scenarios.js";
import { generateStreet } from "../static/js/sim/street.js";
import { defaultPlan, runMonteCarlo } from "../static/js/sim/engine.js";
import {
  applyWeakestLinkChange,
  deriveWeakestLink,
  improvementDelta,
} from "../static/js/ui/journey-logic.js";

const street = generateStreet({ seed: "dayfive-demo:street" });

function replayResult(plan = defaultPlan(), stopAtThaw = false, runs = 200) {
  return runMonteCarlo({
    street,
    weather: DEC2022_ARCHIVE,
    plan,
    policy: { stopAtThaw },
    runs,
    seed: "dayfive-demo",
  });
}

test("archive fixture validates the weather contract and has no silent gaps", () => {
  const weather = validateWeather(DEC2022_ARCHIVE);
  assert.equal(weather.provenance, "OFFICIAL");
  assert.equal(weather.daily.length, 21);
  assert.equal(weather.hourly.length, 21 * 24);
  assert.equal(weather.daily[0].date, "2022-12-05");
  assert.equal(weather.daily.at(-1).date, "2022-12-25");
  for (const day of weather.daily) {
    assert.equal(Number.isFinite(day.tempMinC), true);
    assert.equal(Number.isFinite(day.tempMaxC), true);
  }
  for (const hour of weather.hourly) {
    assert.equal(Number.isFinite(hour.tempC), true);
  }
  assert.match(weather.source, /ERA5 reanalysis — reconstructed weather, not the forecast available at the time/);
});

test("replay need peaks after the coldest day and before the end of the consequence window", () => {
  const result = replayResult();
  assert.equal(result.markers.coldestDate, "2022-12-16");
  assert.equal(result.markers.thawDate, "2022-12-19");
  assert.equal(result.markers.peakNeedDate, "2022-12-20");
  assert.equal(result.markers.dayFiveDate, "2022-12-21");
  assert.ok(result.markers.peakNeedDay > result.markers.coldestDay);
  assert.ok(result.markers.dayFiveIndex < DEC2022_ARCHIVE.daily.length - 1);
});

test("weakest-link suggestion is derived by transparent rules and applied once", () => {
  const plan = defaultPlan();
  const before = replayResult(plan);
  const suggestion = deriveWeakestLink(before, plan);
  assert.equal(suggestion.mode, "missedReply");
  assert.equal(suggestion.title, "Turn the first text into a call");
  assert.deepEqual(suggestion.change, { type: "first-text-to-call" });
  const improvedPlan = applyWeakestLinkChange(plan, suggestion.change);
  assert.equal(plan.checkIns[0].channel, "text");
  assert.equal(improvedPlan.checkIns[0].channel, "call");
  assert.equal(improvedPlan.checkIns[1].channel, "call");
});

test("weakest-link paired rerun produces a finite delta without reshuffling need episodes", () => {
  const plan = defaultPlan();
  const before = replayResult(plan);
  const suggestion = deriveWeakestLink(before, plan);
  const improvedPlan = applyWeakestLinkChange(plan, suggestion.change);
  const after = replayResult(improvedPlan);
  assert.equal(before.needEpisodeRate, after.needEpisodeRate);
  assert.equal(before.highlighted.needEpisodes, after.highlighted.needEpisodes);
  const delta = improvementDelta(before, after);
  assert.equal(Number.isFinite(delta.stillDelta), true);
  assert.equal(Number.isFinite(delta.foundDelta), true);
  assert.ok(delta.stillBefore >= delta.stillAfter);
  assert.match(delta.plainEnglish, /still unvisited/);
});

test("replay documentation and UI share the same timing numbers and honesty sentence", () => {
  const result = replayResult();
  const docs = readFileSync(new URL("../docs/REPLAY.md", import.meta.url), "utf8");
  const html = readFileSync(new URL("../static/index.html", import.meta.url), "utf8");
  assert.match(docs, new RegExp(result.markers.coldestDate));
  assert.match(docs, new RegExp(result.markers.thawDate));
  assert.match(docs, new RegExp(result.markers.peakNeedDate));
  assert.match(docs, new RegExp(result.markers.dayFiveDate));
  assert.match(html, /This is a planning stress test, not a prediction about any person or street\./);
  assert.doesNotMatch(html, /calibration/i);
  assert.match(docs, /not the forecast available at the time/);
});
