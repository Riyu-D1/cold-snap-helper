import { PARAMS, PARAMS_VERSION } from "./params.js";
import { stableValue } from "./rng.js";
import { validateWeather, weatherDayMarkers } from "./weather-scenarios.js";

export const HOUSEHOLD_STATES = Object.freeze({
  OK: "OK",
  NEEDS_CHECK: "NEEDS_CHECK",
  CONTACTED: "CONTACTED",
  VISIT_QUEUED: "VISIT_QUEUED",
  VISITED: "VISITED",
  STILL_UNVISITED: "STILL_UNVISITED",
});

const FAILURE_MODES = Object.freeze([
  "missedReply",
  "deadBattery",
  "unavailableNeighbour",
  "delayedEscalation",
  "capacity",
]);

export function defaultPlan() {
  return {
    checkIns: [
      { hour: 9, channel: "text" },
      { hour: 18, channel: "call" },
    ],
    escalation: [
      { channel: "call", delayHours: 2 },
      { channel: "knock", delayHours: 4 },
      { channel: "visit", delayHours: 6 },
    ],
    visitCapacityPerDay: PARAMS.defaultVisitCapacityPerDay.value,
    stopAtThaw: false,
    continueUntilDay: PARAMS.continueUntilDayDefault.value,
  };
}

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

function normalizePlan(plan, dayCount) {
  const merged = { ...defaultPlan(), ...(plan || {}) };
  if (!Array.isArray(merged.checkIns) || merged.checkIns.length === 0) {
    throw new TypeError("plan.checkIns must be a non-empty array of {hour, channel}");
  }
  if (!Array.isArray(merged.escalation) || merged.escalation.length === 0) {
    throw new TypeError("plan.escalation must be a non-empty array of {channel, delayHours}");
  }
  const allowedChannels = new Set(["text", "call", "knock"]);
  merged.checkIns = merged.checkIns.map((check, index) => {
    if (!Number.isFinite(check.hour) || check.hour < 0 || check.hour >= 24) {
      throw new TypeError(`plan.checkIns[${index}].hour must be a number from 0 up to but not including 24`);
    }
    if (!allowedChannels.has(check.channel)) {
      throw new TypeError(`plan.checkIns[${index}].channel must be text, call, or knock`);
    }
    return { hour: check.hour, channel: check.channel };
  }).sort((a, b) => a.hour - b.hour);
  merged.escalation = merged.escalation.map((step, index) => {
    if (!Number.isFinite(step.delayHours) || step.delayHours < 0) {
      throw new TypeError(`plan.escalation[${index}].delayHours must be a non-negative number`);
    }
    if (!(allowedChannels.has(step.channel) || step.channel === "visit")) {
      throw new TypeError(`plan.escalation[${index}].channel must be text, call, knock, or visit`);
    }
    return { channel: step.channel, delayHours: step.delayHours };
  });
  if (!Number.isInteger(merged.visitCapacityPerDay) || merged.visitCapacityPerDay < 0) {
    throw new TypeError("plan.visitCapacityPerDay must be a non-negative integer");
  }
  if (!Number.isInteger(merged.continueUntilDay) || merged.continueUntilDay < 0) {
    throw new TypeError("plan.continueUntilDay must be a non-negative integer");
  }
  merged.stopAtThaw = Boolean(merged.stopAtThaw);
  merged.continueUntilDay = Math.min(merged.continueUntilDay, dayCount - 1);
  return merged;
}

function validateStreet(street) {
  if (!street || !Array.isArray(street.households) || street.households.length === 0) {
    throw new TypeError("street must contain a non-empty households array");
  }
  const highlighted = street.households.filter((household) => household.highlighted);
  if (highlighted.length !== 1) {
    throw new TypeError("street must contain exactly one highlighted household");
  }
  for (const [index, household] of street.households.entries()) {
    for (const field of ["id", "phoneReliability", "neighbourSupport", "vulnerability"]) {
      if (household[field] === undefined) {
        throw new TypeError(`street.households[${index}] missing required field ${field}`);
      }
    }
  }
}

function coldExposureByDay(street, weather) {
  const threshold = PARAMS.coldThresholdC.value;
  const base = PARAMS.exposureVulnerabilityBase.value;
  const scale = PARAMS.exposureVulnerabilityScale.value;
  return street.households.map((household) => {
    const sensitivity = base + scale * household.vulnerability;
    return weather.daily.map((day) => Math.max(0, threshold - day.tempMinC) * sensitivity);
  });
}

function convolveNeedHazard(exposureByDay, dayCount) {
  const kernel = PARAMS.lagKernelWeights.value;
  return exposureByDay.map((exposure) => {
    const hazard = Array(dayCount).fill(0);
    for (let exposureDay = 0; exposureDay < dayCount; exposureDay += 1) {
      for (let lag = 0; lag < kernel.length; lag += 1) {
        const needDay = exposureDay + lag;
        if (needDay < dayCount) {
          hazard[needDay] += exposure[exposureDay] * kernel[lag];
        }
      }
    }
    return hazard;
  });
}

function buildNeedEpisodes(street, weather, seed, runIndex) {
  const dayCount = weather.daily.length;
  const exposureByDay = coldExposureByDay(street, weather);
  const hazardByDay = convolveNeedHazard(exposureByDay, dayCount);
  const episodes = new Map();

  for (let index = 0; index < street.households.length; index += 1) {
    const household = street.households[index];
    const exposureTotal = exposureByDay[index].reduce((sum, value) => sum + value, 0);
    if (exposureTotal <= 0) continue;
    const hazardTotal = hazardByDay[index].reduce((sum, value) => sum + value, 0);
    if (hazardTotal <= 0) continue;
    const rawProbability = 1 - Math.exp(-PARAMS.baseNeedHazardPerDegreeDay.value * exposureTotal);
    const needProbability = Math.min(PARAMS.maxNeedProbability.value, rawProbability);
    const needDraw = stableValue(seed, "need occurrence", `${runIndex}:${household.id}`);
    if (needDraw >= needProbability) continue;

    const dayDraw = stableValue(seed, "need onset day", `${runIndex}:${household.id}`);
    let cumulative = 0;
    let onsetDay = dayCount - 1;
    for (let day = 0; day < dayCount; day += 1) {
      cumulative += hazardByDay[index][day] / hazardTotal;
      if (dayDraw <= cumulative) {
        onsetDay = day;
        break;
      }
    }
    const hourDraw = stableValue(seed, "need onset hour", `${runIndex}:${household.id}`);
    episodes.set(household.id, {
      household,
      householdIndex: index,
      onsetDay,
      onsetTime: onsetDay * 24 + hourDraw * 24,
      needProbability,
      hazardByDay: hazardByDay[index],
      exposureTotal,
      contactedAt: null,
      visitRequestedAt: null,
      visitedAt: null,
      failureModes: [],
      contactAttempts: 0,
      escalationStarted: false,
    });
  }
  return { episodes, exposureByDay, hazardByDay };
}

function expectedNeedOnsetsByDay(street, hazardByDay, exposureByDay) {
  const dayCount = hazardByDay[0]?.length || 0;
  const expected = Array(dayCount).fill(0);
  for (let index = 0; index < street.households.length; index += 1) {
    const hazardTotal = hazardByDay[index].reduce((sum, value) => sum + value, 0);
    if (hazardTotal <= 0) continue;
    const exposureTotal = exposureByDay[index].reduce((sum, value) => sum + value, 0);
    const rawProbability = 1 - Math.exp(-PARAMS.baseNeedHazardPerDegreeDay.value * exposureTotal);
    const needProbability = Math.min(PARAMS.maxNeedProbability.value, rawProbability);
    for (let day = 0; day < dayCount; day += 1) {
      expected[day] += needProbability * hazardByDay[index][day] / hazardTotal;
    }
  }
  return expected;
}

function channelFailureProbability(household, channel) {
  const deadBattery = PARAMS.deadBatteryProbability.value *
    (1 - PARAMS.phoneReliabilityEffect.value * household.phoneReliability);
  if (channel === "text") {
    return clamp01(PARAMS.missedReplyProbability.value + deadBattery);
  }
  if (channel === "call") {
    return clamp01(PARAMS.missedReplyProbability.value * PARAMS.callMissedReplyMultiplier.value + deadBattery);
  }
  if (channel === "knock") {
    return clamp01(PARAMS.unavailableNeighbourProbability.value *
      (1 - PARAMS.neighbourSupportEffect.value * household.neighbourSupport));
  }
  return 0;
}

function contactOutcome(seed, runIndex, household, time, channel, purpose) {
  const failureProbability = channelFailureProbability(household, channel);
  const key = `${runIndex}|${household.id}|${time.toFixed(3)}|${channel}|${purpose}`;
  const draw = stableValue(seed, "contact success", key);
  if (draw >= failureProbability) return { success: true, failureMode: null };
  let failureMode = "missedReply";
  if (channel === "knock") {
    failureMode = "unavailableNeighbour";
  } else {
    const deadBattery = PARAMS.deadBatteryProbability.value *
      (1 - PARAMS.phoneReliabilityEffect.value * household.phoneReliability);
    const typeDraw = stableValue(seed, "contact failure type", key);
    if (typeDraw < deadBattery / Math.max(failureProbability, 1e-9)) {
      failureMode = "deadBattery";
    }
  }
  return { success: false, failureMode };
}

function recordFailure(episode, failureCounts, failureMode) {
  episode.failureModes.push(failureMode);
  failureCounts[failureMode] += 1;
}

function processEscalationStep({ episode, step, time, seed, runIndex, firstFailureTime, failureCounts, checkedByDay }) {
  if (step.channel === "visit") {
    let visitTime = time;
    const delayedDraw = stableValue(seed, "delayed escalation", `${runIndex}:${episode.household.id}:${firstFailureTime.toFixed(3)}`);
    if (delayedDraw < PARAMS.delayedEscalationProbability.value) {
      recordFailure(episode, failureCounts, "delayedEscalation");
      visitTime += PARAMS.delayedEscalationExtraHours.value;
    }
    episode.visitRequestedAt = visitTime;
    return { complete: true, time: visitTime };
  }
  const outcome = contactOutcome(seed, runIndex, episode.household, time, step.channel, "escalation");
  episode.contactAttempts += 1;
  const day = Math.floor(time / 24);
  if (outcome.success) {
    if (episode.contactedAt === null) episode.contactedAt = time;
    episode.visitRequestedAt = time + PARAMS.arrangeVisitDelayHours.value;
    if (checkedByDay[day] !== undefined) checkedByDay[day] += 1;
    return { complete: true, time };
  }
  recordFailure(episode, failureCounts, outcome.failureMode);
  return { complete: false, time };
}

export function processEscalation({ episode, plan, seed, runIndex, firstFailureTime, thawEndHour, failureCounts, checkedByDay }) {
  for (const step of plan.escalation) {
    const time = firstFailureTime + step.delayHours;
    if (plan.stopAtThaw && time > thawEndHour) return;
    const result = processEscalationStep({
      episode,
      step,
      time,
      seed,
      runIndex,
      firstFailureTime,
      failureCounts,
      checkedByDay,
    });
    if (step.channel === "visit" && plan.stopAtThaw && episode.visitRequestedAt !== null && episode.visitRequestedAt > thawEndHour) {
      episode.visitRequestedAt = null;
      return;
    }
    if (result.complete) return;
  }
}

export function simulateContacts({ episodes, plan, seed, runIndex, thawDay, dayCount }) {
  const failureCounts = Object.fromEntries(FAILURE_MODES.map((mode) => [mode, 0]));
  const checkedByDay = Array(dayCount).fill(0);
  const thawEndHour = (thawDay + 1) * 24 - 1e-6;
  const lastCheckDay = plan.stopAtThaw ? thawDay : plan.continueUntilDay;

  for (const episode of episodes.values()) {
    if (!episode.household.optedIn) continue;
    const scheduled = [];
    for (let day = 0; day <= lastCheckDay; day += 1) {
      for (const check of plan.checkIns) {
        const time = day * 24 + check.hour;
        if (time >= episode.onsetTime) scheduled.push({ day, time, check });
      }
    }
    scheduled.sort((a, b) => a.time - b.time);

    let firstFailureTime = null;
    let escalationIndex = 0;
    let chainActive = false;

    const nextEscalationTime = () => {
      const step = plan.escalation[escalationIndex];
      return step && firstFailureTime !== null ? firstFailureTime + step.delayHours : Number.POSITIVE_INFINITY;
    };

    const processDueEscalation = (beforeTime) => {
      while (chainActive && episode.visitRequestedAt === null && escalationIndex < plan.escalation.length) {
        const time = nextEscalationTime();
        if (time >= beforeTime) return;
        if (plan.stopAtThaw && time > thawEndHour) {
          chainActive = false;
          return;
        }
        const step = plan.escalation[escalationIndex];
        const result = processEscalationStep({
          episode,
          step,
          time,
          seed,
          runIndex,
          firstFailureTime,
          failureCounts,
          checkedByDay,
        });
        if (step.channel === "visit" && plan.stopAtThaw && episode.visitRequestedAt !== null && episode.visitRequestedAt > thawEndHour) {
          episode.visitRequestedAt = null;
          chainActive = false;
          return;
        }
        escalationIndex += 1;
        if (result.complete || escalationIndex >= plan.escalation.length) chainActive = false;
      }
    };

    for (const event of scheduled) {
      processDueEscalation(event.time);
      if (episode.visitRequestedAt !== null) break;
      const outcome = contactOutcome(seed, runIndex, episode.household, event.time, event.check.channel, "scheduled");
      episode.contactAttempts += 1;
      if (outcome.success) {
        if (episode.contactedAt === null) episode.contactedAt = event.time;
        episode.visitRequestedAt = event.time + PARAMS.arrangeVisitDelayHours.value;
        checkedByDay[event.day] += 1;
        break;
      }
      recordFailure(episode, failureCounts, outcome.failureMode);
      if (!episode.escalationStarted) {
        episode.escalationStarted = true;
        firstFailureTime = event.time;
        escalationIndex = 0;
        chainActive = plan.escalation.length > 0;
      }
    }
    processDueEscalation(Number.POSITIVE_INFINITY);
  }
  return { failureCounts, checkedByDay };
}

export function allocateVisits({ episodes, plan, dayCount }) {
  const requests = [];
  for (const episode of episodes.values()) {
    if (episode.visitRequestedAt !== null) {
      requests.push({
        episode,
        requestTime: episode.visitRequestedAt,
        onsetTime: episode.onsetTime,
        householdId: episode.household.id,
      });
    }
  }
  requests.sort((a, b) =>
    a.requestTime - b.requestTime ||
    a.onsetTime - b.onsetTime ||
    a.householdId.localeCompare(b.householdId)
  );

  const visitsByDay = Array(dayCount).fill(0);
  const capacityByDay = Array(dayCount).fill(0);
  const nextAvailableByDay = Array(dayCount).fill(null);
  const unplaced = [];
  for (const request of requests) {
    let placed = false;
    const firstDay = Math.max(0, Math.floor(request.requestTime / 24));
    for (let day = firstDay; day < dayCount; day += 1) {
      if (visitsByDay[day] >= plan.visitCapacityPerDay) continue;
      const dayStart = day * 24 + PARAMS.visitStartHour.value;
      const availableAt = nextAvailableByDay[day] ?? dayStart;
      const visitTime = Math.max(request.requestTime, availableAt);
      if (visitTime >= (day + 1) * 24) continue;
      visitsByDay[day] += 1;
      capacityByDay[day] += 1;
      nextAvailableByDay[day] = visitTime + PARAMS.visitDurationHours.value;
      request.episode.visitedAt = visitTime;
      request.episode.visitDay = day;
      placed = true;
      break;
    }
    if (!placed) unplaced.push(request.episode);
  }
  for (const episode of unplaced) {
    episode.capacityBlocked = true;
  }
  return { visitsByDay, capacityByDay, unplaced };
}

function representativeStates(street, episodes, dayCount, dayFiveIndex) {
  const byId = new Map(street.households.map((household) => [household.id, {
    householdId: household.id,
    highlighted: household.highlighted,
    days: Array(dayCount).fill(HOUSEHOLD_STATES.OK),
  }]));

  for (const episode of episodes.values()) {
    const row = byId.get(episode.household.id);
    for (let day = 0; day < dayCount; day += 1) {
      const end = (day + 1) * 24 - 1e-6;
      let state = HOUSEHOLD_STATES.OK;
      if (episode.visitedAt !== null && episode.visitedAt <= end) {
        state = HOUSEHOLD_STATES.VISITED;
      } else if (episode.visitRequestedAt !== null && episode.visitRequestedAt <= end) {
        state = HOUSEHOLD_STATES.VISIT_QUEUED;
      } else if (episode.contactedAt !== null && episode.contactedAt <= end) {
        state = HOUSEHOLD_STATES.CONTACTED;
      } else if (episode.onsetTime <= end) {
        state = day >= dayFiveIndex ? HOUSEHOLD_STATES.STILL_UNVISITED : HOUSEHOLD_STATES.NEEDS_CHECK;
      }
      row.days[day] = state;
    }
  }
  return [...byId.values()];
}

function percentile(sorted, probability) {
  if (sorted.length === 0) return null;
  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil(probability * sorted.length) - 1));
  return sorted[index];
}

function rankFailureModes(counts, episodes) {
  return Object.entries(counts)
    .map(([mode, count]) => ({
      mode,
      count,
      perNeedEpisode: episodes > 0 ? count / episodes : 0,
    }))
    .sort((a, b) => b.count - a.count || a.mode.localeCompare(b.mode));
}

export function runMonteCarlo({ street, weather: inputWeather, plan: inputPlan, policy = {}, runs = 1000, seed = "dayfive-demo" } = {}) {
  validateStreet(street);
  if (!Number.isInteger(runs) || runs < 1 || runs > 10000) {
    throw new TypeError("runs must be an integer between 1 and 10000");
  }
  const weather = validateWeather(inputWeather);
  const dayCount = weather.daily.length;
  const plan = normalizePlan({ ...inputPlan, ...policy }, dayCount);
  const kernel = PARAMS.lagKernelWeights.value;
  const peakLagDay = kernel.indexOf(Math.max(...kernel));
  const markers = weatherDayMarkers(weather, PARAMS.thawMinTempC.value);
  const requestedDayFiveIndex = markers.coldestDay + peakLagDay;
  const dayFiveComplete = requestedDayFiveIndex < dayCount;
  const dayFiveIndex = Math.min(dayCount - 1, requestedDayFiveIndex);
  if (!plan.stopAtThaw) {
    plan.continueUntilDay = dayFiveIndex;
  }

  const exposureByDay = coldExposureByDay(street, weather);
  const deterministicHazard = convolveNeedHazard(exposureByDay, dayCount);
  const expectedOnsets = expectedNeedOnsetsByDay(street, deterministicHazard, exposureByDay);
  let peakNeedDay = 0;
  for (let day = 1; day < dayCount; day += 1) {
    if (expectedOnsets[day] > expectedOnsets[peakNeedDay]) peakNeedDay = day;
  }

  const aggregateFailureCounts = Object.fromEntries(FAILURE_MODES.map((mode) => [mode, 0]));
  const daily = Array.from({ length: dayCount }, () => ({
    demand: 0,
    checked: 0,
    visited: 0,
    unvisited: 0,
    capacityUsed: 0,
  }));
  const stillUnvisitedByDay = Array(dayCount).fill(0);
  const timeToFind = [];
  const highlightedTimes = [];
  let needEpisodes = 0;
  let foundEpisodes = 0;
  let foundWithin4 = 0;
  let foundWithin12 = 0;
  let foundWithin24 = 0;
  let highlightedNeedCount = 0;
  let highlightedStillUnvisitedDayFive = 0;
  let highlightedCapacityBlocked = 0;
  let contactAttempts = 0;
  let representative = null;
  let capacityExceeded = false;

  for (let runIndex = 0; runIndex < runs; runIndex += 1) {
    const { episodes } = buildNeedEpisodes(street, weather, seed, runIndex);
    const contactResult = simulateContacts({
      episodes,
      plan,
      seed,
      runIndex,
      thawDay: markers.thawDay,
      dayCount,
    });
    const visitResult = allocateVisits({ episodes, plan, dayCount });

    for (const mode of FAILURE_MODES) aggregateFailureCounts[mode] += contactResult.failureCounts[mode];
    for (let day = 0; day < dayCount; day += 1) {
      daily[day].checked += contactResult.checkedByDay[day];
      daily[day].visited += visitResult.visitsByDay[day];
      daily[day].capacityUsed += visitResult.capacityByDay[day];
      if (visitResult.visitsByDay[day] > plan.visitCapacityPerDay) capacityExceeded = true;
    }

    needEpisodes += episodes.size;
    for (const episode of episodes.values()) {
      contactAttempts += episode.contactAttempts;
      const activeFrom = episode.onsetTime;
      const found = episode.visitedAt !== null;
      if (found) {
        foundEpisodes += 1;
        const delay = episode.visitedAt - activeFrom;
        timeToFind.push(delay);
        if (delay <= 4) foundWithin4 += 1;
        if (delay <= 12) foundWithin12 += 1;
        if (delay <= 24) foundWithin24 += 1;
      }
      for (let day = 0; day < dayCount; day += 1) {
        const end = (day + 1) * 24 - 1e-6;
        if (episode.onsetTime <= end) {
          daily[day].demand += 1;
          if (episode.visitedAt === null || episode.visitedAt > end) {
            daily[day].unvisited += 1;
            stillUnvisitedByDay[day] += 1;
          }
        }
      }
      if (episode.capacityBlocked) {
        aggregateFailureCounts.capacity += 1;
        if (episode.household.highlighted) highlightedCapacityBlocked += 1;
      }
      if (episode.household.highlighted) {
        highlightedNeedCount += 1;
        if (found) highlightedTimes.push(episode.visitedAt - episode.onsetTime);
        if (dayFiveComplete) {
          const dayFiveEnd = (dayFiveIndex + 1) * 24 - 1e-6;
          if (episode.onsetTime <= dayFiveEnd && (episode.visitedAt === null || episode.visitedAt > dayFiveEnd)) {
            highlightedStillUnvisitedDayFive += 1;
          }
        }
      }
    }

    if (runIndex === 0) {
      representative = {
        runIndex,
        note: "The first seeded run, chosen in advance so it is stable and inspectable; it is not cherry-picked.",
        householdStates: representativeStates(street, episodes, dayCount, dayFiveIndex),
      };
    }
  }

  timeToFind.sort((a, b) => a - b);
  highlightedTimes.sort((a, b) => a - b);
  const denominator = Math.max(1, needEpisodes);
  const average = (value) => value / runs;
  const dailyCurves = daily.map((day, index) => ({
    day: index,
    date: weather.daily[index].date,
    demand: average(day.demand),
    checked: average(day.checked),
    visited: average(day.visited),
    unvisited: average(day.unvisited),
    capacityUsed: average(day.capacityUsed),
  }));

  const warnings = [...weather.warnings];
  if (capacityExceeded) warnings.push("Internal capacity check failed; inspect capacity audit before using results.");
  if (plan.visitCapacityPerDay === 0) warnings.push("Visit capacity is zero, so every confirmed need remains unvisited.");
  if (!dayFiveComplete) warnings.push("The weather input ends before the modelled Day Five outcome day; Day Five comparison metrics are unavailable rather than relabelling the final available day.");

  return {
    runs,
    seed,
    paramsVersion: PARAMS_VERSION,
    provenance: weather.provenance,
    source: weather.source,
    place: weather.place,
    fetchedAt: weather.fetchedAt,
    plan,
    markers: {
      coldestDay: markers.coldestDay,
      thawDay: markers.thawDay,
      thawObserved: markers.thawObserved,
      peakNeedDay,
      dayFiveIndex,
      requestedDayFiveIndex,
      dayFiveComplete,
      coldestDate: weather.daily[markers.coldestDay].date,
      thawDate: weather.daily[markers.thawDay].date,
      peakNeedDate: weather.daily[peakNeedDay].date,
      dayFiveDate: dayFiveComplete ? weather.daily[dayFiveIndex].date : null,
      evaluationEndDate: weather.daily[dayFiveIndex].date,
    },
    needEpisodes,
    needEpisodeRate: needEpisodes / (runs * street.households.length),
    foundEpisodes,
    foundWithin4h: foundWithin4 / denominator,
    foundWithin12h: foundWithin12 / denominator,
    foundWithin24h: foundWithin24 / denominator,
    medianTimeToFindHours: percentile(timeToFind, 0.5),
    p90TimeToFindHours: percentile(timeToFind, 0.9),
    highlighted: {
      residentId: street.highlightedResidentId,
      needEpisodes: highlightedNeedCount,
      needProbability: highlightedNeedCount / runs,
      stillUnvisitedDayFive: dayFiveComplete
        ? (highlightedNeedCount > 0 ? highlightedStillUnvisitedDayFive / highlightedNeedCount : 0)
        : null,
      stillUnvisitedDayFiveCount: dayFiveComplete ? highlightedStillUnvisitedDayFive : null,
      capacityBlockedCount: highlightedCapacityBlocked,
      medianTimeToFindHours: percentile(highlightedTimes, 0.5),
    },
    expectedStillUnvisitedByDay: stillUnvisitedByDay.map(average),
    daily: dailyCurves,
    expectedNeedOnsetsByDay: expectedOnsets,
    failureModeCounts: aggregateFailureCounts,
    failureModeRanking: rankFailureModes(aggregateFailureCounts, needEpisodes),
    contactAttempts,
    capacityAudit: {
      exceeded: capacityExceeded,
      maxVisitsInAnyDay: Math.max(...daily.map((day) => day.capacityUsed / runs), 0),
      capacityPerDay: plan.visitCapacityPerDay,
    },
    representative,
    warnings,
  };
}

export function runRepresentative(options) {
  return runMonteCarlo({ ...options, runs: 1 }).representative;
}
