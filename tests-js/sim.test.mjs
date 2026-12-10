import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { PARAMS } from "../static/js/sim/params.js";
import { generateStreet } from "../static/js/sim/street.js";
import { bundledSampleWeather, mildWeather, validateWeather } from "../static/js/sim/weather-scenarios.js";
import { allocateVisits, defaultPlan, processEscalation, runMonteCarlo, simulateContacts } from "../static/js/sim/engine.js";

const seed = "dayfive-test";
const street = generateStreet({ seed: `${seed}:street` });
const weather = bundledSampleWeather();
const plan = defaultPlan();

function run(policy = {}, overrides = {}) {
  return runMonteCarlo({
    street,
    weather,
    plan,
    policy,
    runs: 200,
    seed,
    ...overrides,
  });
}

test("a) determinism: identical inputs give identical aggregates and representative states", () => {
  const first = run({ stopAtThaw: false });
  const second = run({ stopAtThaw: false });
  assert.deepEqual(second.failureModeCounts, first.failureModeCounts);
  assert.deepEqual(second.daily, first.daily);
  assert.equal(second.needEpisodes, first.needEpisodes);
  assert.deepEqual(second.representative, first.representative);

  const otherSeed = run({ stopAtThaw: false }, { seed: "different-seed" });
  assert.notEqual(otherSeed.needEpisodes, first.needEpisodes);
  assert.notDeepEqual(otherSeed.failureModeCounts, first.failureModeCounts);
  const otherStreet = generateStreet({ seed: "other-street" });
  assert.notDeepEqual(otherStreet.households.map((h) => h.vulnerability), street.households.map((h) => h.vulnerability));
});

test("b) paired A/B fairness: only policy changes and continuing is strictly better on bundled sample", () => {
  const stop = run({ stopAtThaw: true });
  const cont = run({ stopAtThaw: false });
  assert.equal(stop.needEpisodes, cont.needEpisodes, "paired common random numbers must produce identical need streams");
  assert.equal(stop.seed, cont.seed);
  assert.ok(cont.highlighted.stillUnvisitedDayFive <= stop.highlighted.stillUnvisitedDayFive);
  assert.ok(cont.highlighted.stillUnvisitedDayFive < stop.highlighted.stillUnvisitedDayFive, "sample should show strict Day Five improvement");
});

test("c) Day Five property: peak need is after coldest day and thaw, with higher demand", () => {
  const result = run({ stopAtThaw: false });
  assert.ok(result.markers.peakNeedDay > result.markers.coldestDay);
  assert.ok(result.markers.peakNeedDay > result.markers.thawDay);
  assert.ok(result.expectedNeedOnsetsByDay[result.markers.peakNeedDay] > result.expectedNeedOnsetsByDay[result.markers.coldestDay]);
});

test("d) mild weather produces no or near-zero urgent outcomes", () => {
  const mild = run({ stopAtThaw: false }, { weather: mildWeather() });
  assert.equal(mild.needEpisodes, 0);
  assert.equal(mild.highlighted.stillUnvisitedDayFive, 0);
  assert.equal(mild.foundEpisodes, 0);
});

test("e) monotonicity: colder weather does not reduce need; capacity does not worsen outcomes", () => {
  const baseline = run({ stopAtThaw: false });
  const colderWeather = structuredClone(weather);
  for (const day of colderWeather.daily) day.tempMinC -= 2;
  const colder = run({ stopAtThaw: false }, { weather: colderWeather });
  assert.ok(colder.needEpisodeRate >= baseline.needEpisodeRate);

  const lowCapacityPlan = { ...plan, visitCapacityPerDay: 1 };
  const highCapacityPlan = { ...plan, visitCapacityPerDay: 5 };
  const low = run({ stopAtThaw: false }, { plan: lowCapacityPlan });
  const high = run({ stopAtThaw: false }, { plan: highCapacityPlan });
  assert.ok(high.highlighted.stillUnvisitedDayFive <= low.highlighted.stillUnvisitedDayFive);
  if (low.medianTimeToFindHours !== null && high.medianTimeToFindHours !== null) {
    assert.ok(high.medianTimeToFindHours <= low.medianTimeToFindHours);
  }
});

test("f) capacity and probability invariants hold", () => {
  const result = run({ stopAtThaw: false });
  for (const probability of [result.foundWithin4h, result.foundWithin12h, result.foundWithin24h, result.highlighted.stillUnvisitedDayFive]) {
    assert.ok(probability >= 0 && probability <= 1);
  }
  assert.equal(result.capacityAudit.exceeded, false);
  assert.ok(result.failureModeRanking.length >= 5);
  const failureTotal = Object.values(result.failureModeCounts).reduce((sum, value) => sum + value, 0);
  assert.ok(failureTotal <= result.contactAttempts + result.needEpisodes, "failure counts must reconcile with simulated events");
});

test("g) lag kernel sums to 1 and peaks on day 4, 5, or 6", () => {
  const kernel = PARAMS.lagKernelWeights.value;
  const total = kernel.reduce((sum, value) => sum + value, 0);
  assert.ok(Math.abs(total - 1) < 1e-9);
  const peak = kernel.indexOf(Math.max(...kernel));
  assert.ok(peak >= 4 && peak <= 6);
});

test("h) simulation code contains no forbidden nondeterministic clock/random APIs", () => {
  const directory = new URL("../static/js/sim/", import.meta.url).pathname;
  for (const file of readdirSync(directory).filter((name) => name.endsWith(".js"))) {
    const source = readFileSync(join(directory, file), "utf8");
    assert.doesNotMatch(source, /Math\.random|Date\.now|new\s+Date/, `${file} must be deterministic`);
  }
});

test("i) malformed weather and plan inputs produce documented errors or warnings", () => {
  assert.throws(() => validateWeather({ daily: [], hourly: [] }), /weather\.daily/);
  assert.throws(() => run({ stopAtThaw: false }, { plan: { ...plan, visitCapacityPerDay: -1 } }), /visitCapacityPerDay/);
  const patched = structuredClone(weather);
  patched.daily[0].snowCm = null;
  const validated = validateWeather(patched);
  assert.equal(validated.daily[0].snowCm, 0);
  assert.ok(validated.warnings.some((warning) => warning.includes("snowCm")));
});

test("j) highlighted resident is present, exactly once, and tracked separately", () => {
  const highlighted = street.households.filter((household) => household.highlighted);
  assert.equal(highlighted.length, 1);
  assert.equal(street.highlightedResidentId, highlighted[0].id);
  const result = run({ stopAtThaw: false });
  assert.equal(result.highlighted.residentId, highlighted[0].id);
  assert.ok(result.highlighted.needEpisodes > 0);
  assert.ok(result.representative.householdStates.some((row) => row.householdId === highlighted[0].id && row.highlighted));
});


test("k) routine visits cannot overlap when requests arrive after nominal slots", () => {
  const makeEpisode = (id, requestTime) => ({
    household: { id },
    visitRequestedAt: requestTime,
    onsetTime: requestTime - 1,
    visitedAt: null,
    visitDay: null,
  });
  const first = makeEpisode("a", 10.4);
  const second = makeEpisode("b", 10.5);
  allocateVisits({
    episodes: new Map([["a", first], ["b", second]]),
    plan: { visitCapacityPerDay: 2 },
    dayCount: 2,
  });
  assert.equal(first.visitedAt, 10.4);
  assert.equal(second.visitedAt, 10.4 + PARAMS.visitDurationHours.value);
  assert.ok(second.visitedAt >= first.visitedAt + PARAMS.visitDurationHours.value);
});


test("l) escalation delayHours are measured from the missed check-in", () => {
  const episode = {
    household: { id: "h", phoneReliability: 0, neighbourSupport: 0 },
    failureModes: [],
    contactAttempts: 0,
    contactedAt: null,
    visitRequestedAt: null,
  };
  const failureCounts = Object.fromEntries(["missedReply", "deadBattery", "unavailableNeighbour", "delayedEscalation", "capacity"].map((mode) => [mode, 0]));
  processEscalation({
    episode,
    plan: {
      escalation: [
        { channel: "call", delayHours: 2 },
        { channel: "knock", delayHours: 4 },
        { channel: "visit", delayHours: 6 },
      ],
    },
    seed: "scan11",
    runIndex: 0,
    firstFailureTime: 9,
    thawEndHour: 999,
    failureCounts,
    checkedByDay: Array(20).fill(0),
  });
  assert.equal(episode.contactAttempts, 2);
  assert.equal(episode.visitRequestedAt, 15);
});


test("m) escalation is interleaved with later scheduled check-ins in time order", () => {
  const episode = {
    household: { id: "h", optedIn: true, phoneReliability: 0, neighbourSupport: 0 },
    onsetTime: 0,
    contactedAt: null,
    visitRequestedAt: null,
    failureModes: [],
    contactAttempts: 0,
    escalationStarted: false,
  };
  const result = simulateContacts({
    episodes: new Map([["h", episode]]),
    plan: {
      checkIns: [
        { hour: 9, channel: "text" },
        { hour: 10, channel: "call" },
      ],
      escalation: [
        { channel: "knock", delayHours: 2 },
        { channel: "visit", delayHours: 6 },
      ],
      stopAtThaw: false,
      continueUntilDay: 2,
      visitCapacityPerDay: 1,
    },
    seed: "inter9",
    runIndex: 0,
    thawDay: 2,
    dayCount: 3,
  });
  assert.equal(episode.contactedAt, 10);
  assert.equal(episode.visitRequestedAt, 11);
  assert.equal(episode.contactAttempts, 2);
  assert.deepEqual(episode.failureModes, ["missedReply"]);
  assert.equal(result.failureCounts.unavailableNeighbour, 0);
});


test("n) truncated weather does not relabel its final day as a Day Five outcome", () => {
  const shortWeather = structuredClone(weather);
  shortWeather.daily = shortWeather.daily.slice(0, 6);
  shortWeather.hourly = shortWeather.hourly.slice(0, 6 * 24);
  const result = run({ stopAtThaw: false }, { weather: shortWeather });
  assert.equal(result.markers.dayFiveComplete, false);
  assert.equal(result.markers.dayFiveDate, null);
  assert.equal(result.markers.requestedDayFiveIndex, 7);
  assert.equal(result.markers.dayFiveIndex, 5);
  assert.equal(result.highlighted.stillUnvisitedDayFive, null);
  assert.equal(result.highlighted.stillUnvisitedDayFiveCount, null);
  assert.ok(result.warnings.some((warning) => warning.includes("ends before the modelled Day Five")));
});


test("o) a reply before the thaw cutoff still queues its visit after midnight", () => {
  const episode = {
    household: { id: "h", optedIn: true, phoneReliability: 0, neighbourSupport: 0 },
    onsetTime: 0,
    contactedAt: null,
    visitRequestedAt: null,
    failureModes: [],
    contactAttempts: 0,
    escalationStarted: false,
  };
  simulateContacts({
    episodes: new Map([["h", episode]]),
    plan: {
      checkIns: [{ hour: 22, channel: "text" }],
      escalation: [
        { channel: "call", delayHours: 1 },
        { channel: "visit", delayHours: 3 },
      ],
      stopAtThaw: true,
      continueUntilDay: 2,
      visitCapacityPerDay: 1,
    },
    seed: "thaw4",
    runIndex: 0,
    thawDay: 0,
    dayCount: 3,
  });
  assert.equal(episode.contactedAt, 23);
  assert.equal(episode.visitRequestedAt, 24);
});


test("p) weather with no thaw is marked as unobserved rather than a real thaw", () => {
  const frozen = structuredClone(weather);
  for (const day of frozen.daily) {
    day.tempMinC = -4;
    day.tempMaxC = 0;
  }
  const result = run({ stopAtThaw: true }, { weather: frozen });
  assert.equal(result.markers.thawObserved, false);
  assert.equal(result.markers.thawDay, frozen.daily.length - 1);
});
