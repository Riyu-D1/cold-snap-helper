import test from "node:test";
import assert from "node:assert/strict";
import { runMonteCarlo, defaultPlan } from "../static/js/sim/engine.js";
import { generateStreet } from "../static/js/sim/street.js";
import { bundledSampleWeather } from "../static/js/sim/weather-scenarios.js";
import {
  buildTimeline,
  calendarPlanRows,
  deriveAbDelta,
  formatIsoDate,
  formatPercent,
  frameForDay,
  framesFromRepresentative,
  sortedFailureModes,
  stateSummary,
  splitCheckInsForForm,
  mergeVisibleCheckIns,
} from "../static/js/ui/journey-logic.js";

const seed = "dayfive-demo";
const street = generateStreet({ seed: `${seed}:street` });
const weather = bundledSampleWeather();
const plan = defaultPlan();
const stop = runMonteCarlo({ street, weather, plan, policy: { stopAtThaw: true }, runs: 100, seed });
const cont = runMonteCarlo({ street, weather, plan, policy: { stopAtThaw: false }, runs: 100, seed });

test("A/B delta is derived from paired results, not hard-coded", () => {
  const delta = deriveAbDelta(stop, cont);
  assert.equal(delta.stop, stop.highlighted.stillUnvisitedDayFive);
  assert.equal(delta.continue, cont.highlighted.stillUnvisitedDayFive);
  assert.equal(delta.absolute, stop.highlighted.stillUnvisitedDayFive - cont.highlighted.stillUnvisitedDayFive);
  assert.ok(delta.plainEnglish.includes(formatPercent(delta.absolute)));
});

test("timeline marker derivation marks coldest, thaw, Day Five and peak need", () => {
  const timeline = buildTimeline(cont);
  assert.equal(timeline.filter((day) => day.isColdest).length, 1);
  assert.equal(timeline.filter((day) => day.isThaw).length, 1);
  assert.equal(timeline.filter((day) => day.isDayFive).length, 1);
  assert.equal(timeline.filter((day) => day.isPeakNeed).length, 1);
  assert.equal(timeline[cont.markers.thawDay].isThaw, true);
});

test("calendar derivation marks thaw and Day Five check-again day in plain English", () => {
  const rows = calendarPlanRows(cont);
  assert.equal(rows.length, weather.daily.length);
  assert.ok(rows[cont.markers.thawDay].marker.includes("ice starts melting"));
  assert.ok(rows[cont.markers.dayFiveIndex].marker.includes("Day Five check-again day"));
  assert.equal(formatIsoDate("2026-12-16"), "16 Dec");
});



test("calendar rows respect stop-at-thaw and print exact check-in times and channels", () => {
  const rows = calendarPlanRows(stop);
  const afterThaw = rows[stop.markers.thawDay + 1];
  assert.equal(afterThaw.action, "Close the loop and note what happened");
  assert.match(rows[0].action, /09:00 by text/);
  assert.match(rows[0].action, /18:00 by call/);
  assert.match(rows[0].action, /follow the ladder below/);
});

test("failure mode sorting is stable and descending", () => {
  const sorted = sortedFailureModes(cont);
  for (let index = 1; index < sorted.length; index += 1) {
    assert.ok(sorted[index - 1].count >= sorted[index].count);
  }
});

test("representative frame indexing is exact and clamps out-of-range days", () => {
  const frames = framesFromRepresentative(cont.representative);
  assert.equal(frames.length, weather.daily.length);
  assert.equal(frameForDay(cont.representative, 0).day, 0);
  assert.equal(frameForDay(cont.representative, 999).day, weather.daily.length - 1);
  const firstAgain = frameForDay(cont.representative, 0);
  assert.deepEqual(firstAgain, frames[0], "scrubbing backwards is exact");
});

test("state summary gives a DOM text alternative to the canvas", () => {
  const frame = frameForDay(cont.representative, cont.markers.dayFiveIndex);
  const summary = stateSummary(frame.states);
  assert.ok(summary.length > 0);
  assert.match(summary, /no known need|needs a check|visited|still unvisited/);
});


test("weakest-link extra morning calls preserve the real evening check when synced to the form", () => {
  const split = splitCheckInsForForm([
    { hour: 7, channel: "call" },
    { hour: 9, channel: "text" },
    { hour: 18, channel: "call" },
  ]);
  assert.equal(split.morning.hour, 7);
  assert.equal(split.evening.hour, 18);
  assert.deepEqual(split.extras, [{ hour: 9, channel: "text" }]);
  const merged = mergeVisibleCheckIns(split.morning, split.evening, split.extras);
  assert.deepEqual(merged.map((check) => check.hour), [7, 9, 18]);
});


test("truncated weather produces an unavailable A/B comparison rather than a false zero", () => {
  const shortWeather = structuredClone(weather);
  shortWeather.daily = shortWeather.daily.slice(0, 6);
  shortWeather.hourly = shortWeather.hourly.slice(0, 6 * 24);
  const shortStop = runMonteCarlo({ street, weather: shortWeather, plan, policy: { stopAtThaw: true }, runs: 20, seed });
  const shortCont = runMonteCarlo({ street, weather: shortWeather, plan, policy: { stopAtThaw: false }, runs: 20, seed });
  const delta = deriveAbDelta(shortStop, shortCont);
  assert.equal(delta.available, false);
  assert.equal(delta.absolute, null);
  assert.match(delta.plainEnglish, /unavailable rather than relabelling/);
  assert.equal(formatPercent(null), "not available");
});


test("a suggested added call is the removable extra, not the original morning check", () => {
  const split = splitCheckInsForForm([
    { hour: 7, channel: "call", addedBySuggestion: true },
    { hour: 9, channel: "text" },
    { hour: 18, channel: "call" },
  ]);
  assert.deepEqual(split.morning, { hour: 9, channel: "text" });
  assert.deepEqual(split.evening, { hour: 18, channel: "call" });
  assert.deepEqual(split.extras, [{ hour: 7, channel: "call", addedBySuggestion: true }]);
});
