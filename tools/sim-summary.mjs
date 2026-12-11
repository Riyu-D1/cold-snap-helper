import { performance } from "node:perf_hooks";
import { runMonteCarlo, defaultPlan } from "../static/js/sim/engine.js";
import { generateStreet } from "../static/js/sim/street.js";
import { bundledSampleWeather } from "../static/js/sim/weather-scenarios.js";

function argValue(name, fallback) {
  const index = process.argv.indexOf(name);
  if (index === -1 || index + 1 >= process.argv.length) return fallback;
  return process.argv[index + 1];
}

function percent(value) {
  return `${(value * 100).toFixed(1)}%`;
}

function hours(value) {
  return value === null ? "not found" : `${value.toFixed(1)}h`;
}

const seed = argValue("--seed", "dayfive-demo");
const runs = Number.parseInt(argValue("--runs", "1000"), 10);
const street = generateStreet({ seed: `${seed}:street` });
const weather = bundledSampleWeather();
const basePlan = defaultPlan();

const started = performance.now();
const stop = runMonteCarlo({
  street,
  weather,
  plan: basePlan,
  policy: { stopAtThaw: true },
  runs,
  seed,
});
const cont = runMonteCarlo({
  street,
  weather,
  plan: basePlan,
  policy: { stopAtThaw: false },
  runs,
  seed,
});
const elapsed = performance.now() - started;

function printPolicy(label, result) {
  console.log(`\n${label}`);
  console.log(`  Needs a visit episodes: ${result.needEpisodes} across ${result.runs} runs`);
  console.log(`  Found within 4h: ${percent(result.foundWithin4h)}`);
  console.log(`  Found within 12h: ${percent(result.foundWithin12h)}`);
  console.log(`  Found within 24h: ${percent(result.foundWithin24h)}`);
  console.log(`  Median time to find: ${hours(result.medianTimeToFindHours)}`);
  console.log(`  Highlighted resident needs a visit: ${percent(result.highlighted.needProbability)} of runs`);
  console.log(`  Highlighted resident still unvisited on Day Five: ${percent(result.highlighted.stillUnvisitedDayFive)} of need episodes`);
  console.log(`  Top failure modes: ${result.failureModeRanking.slice(0, 3).map((item) => `${item.mode} (${item.count})`).join(", ")}`);
}

console.log("Day Five simulation summary");
console.log(`Seed: ${seed}; runs per policy: ${runs}; provenance: ${weather.provenance}`);
console.log(`Place: ${weather.place}`);
console.log(`Coldest day: day ${cont.markers.coldestDay} (${cont.markers.coldestDate})`);
console.log(`Thaw day: day ${cont.markers.thawDay} (${cont.markers.thawDate})`);
console.log(`Modelled peak-need day: day ${cont.markers.peakNeedDay} (${cont.markers.peakNeedDate})`);
console.log(`Day Five marker: day ${cont.markers.dayFiveIndex} (${cont.markers.dayFiveDate})`);
printPolicy("Policy A — stop checking at the thaw", stop);
printPolicy("Policy B — continue checking to Day Five", cont);
const delta = stop.highlighted.stillUnvisitedDayFive - cont.highlighted.stillUnvisitedDayFive;
console.log(`\nPaired A/B delta: continuing to Day Five reduces still-unvisited need episodes by ${percent(delta)} in absolute terms.`);
console.log(`Runtime for both policies: ${elapsed.toFixed(1)} ms (${(elapsed / 2).toFixed(1)} ms per policy).`);
if (cont.warnings.length > 0) {
  console.log(`Warnings: ${cont.warnings.join(" | ")}`);
}
