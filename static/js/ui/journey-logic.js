export const STATE_LABELS = Object.freeze({
  OK: "No known need",
  NEEDS_CHECK: "Needs a check",
  CONTACTED: "Contacted",
  VISIT_QUEUED: "Visit queued",
  VISITED: "Visited",
  STILL_UNVISITED: "Still unvisited",
});

export const FAILURE_MODE_LABELS = Object.freeze({
  missedReply: "Missed reply",
  deadBattery: "Dead battery or phone off",
  unavailableNeighbour: "Neighbour unavailable",
  delayedEscalation: "Escalation delayed",
  capacity: "No visit capacity",
});

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatPercent(value, digits = 1) {
  if (!Number.isFinite(value)) return "not available";
  return `${(value * 100).toFixed(digits)}%`;
}

export function formatIsoDate(date) {
  const parts = String(date).split("-").map(Number);
  if (parts.length !== 3 || parts.some((part) => !Number.isFinite(part))) return String(date);
  return `${parts[2]} ${MONTHS[parts[1] - 1]}`;
}

export function framesFromRepresentative(representative) {
  if (!representative || !Array.isArray(representative.householdStates)) return [];
  const dayCount = Math.max(...representative.householdStates.map((row) => row.days.length), 0);
  const frames = [];
  for (let day = 0; day < dayCount; day += 1) {
    const states = {};
    for (const row of representative.householdStates) {
      states[row.householdId] = row.days[day] || "OK";
    }
    frames.push({ day, states });
  }
  return frames;
}

export function frameForDay(representative, day) {
  const frames = framesFromRepresentative(representative);
  if (frames.length === 0) return { day: 0, states: {} };
  const index = Math.max(0, Math.min(frames.length - 1, Number(day) || 0));
  return frames[index];
}

export function countStates(states) {
  const counts = {};
  for (const state of Object.values(states || {})) {
    counts[state] = (counts[state] || 0) + 1;
  }
  return counts;
}

export function stateSummary(states) {
  const counts = countStates(states);
  const parts = [];
  for (const [state, label] of Object.entries(STATE_LABELS)) {
    if (counts[state]) parts.push(`${counts[state]} ${label.toLowerCase()}`);
  }
  return parts.length ? parts.join("; ") : "No household state data";
}

export function deriveAbDelta(stopResult, continueResult) {
  const stop = stopResult.highlighted.stillUnvisitedDayFive;
  const cont = continueResult.highlighted.stillUnvisitedDayFive;
  const available = Number.isFinite(stop) && Number.isFinite(cont);
  const absolute = available ? stop - cont : null;
  const relative = available && stop > 0 ? absolute / stop : null;
  const stopCount = stopResult.highlighted.stillUnvisitedDayFiveCount;
  const continueCount = continueResult.highlighted.stillUnvisitedDayFiveCount;
  const needCount = continueResult.highlighted.needEpisodes;
  return {
    stop,
    continue: cont,
    absolute,
    relative,
    available,
    stopCount,
    continueCount,
    needCount,
    plainEnglish: available
      ? `Across ${needCount} simulated cold snaps where Mrs A needs a visit, continuing checks to Day Five leaves ${continueCount} still unvisited (${formatPercent(cont)}), compared with ${stopCount} (${formatPercent(stop)}) when checks stop at the thaw — an absolute reduction of ${formatPercent(absolute)}.`
      : "The weather input ends before the modelled Day Five outcome day, so the Day Five comparison is unavailable rather than relabelling the final available day.",
  };
}

export function buildTimeline(result) {
  return result.daily.map((day) => ({
    day: day.day,
    date: day.date,
    label: formatIsoDate(day.date),
    demand: day.demand,
    unvisited: day.unvisited,
    visited: day.visited,
    isColdest: day.day === result.markers.coldestDay,
    isThaw: result.markers.thawObserved !== false && day.day === result.markers.thawDay,
    isNoThawEnd: result.markers.thawObserved === false && day.day === result.markers.thawDay,
    isPeakNeed: day.day === result.markers.peakNeedDay,
    isDayFive: result.markers.dayFiveComplete !== false && day.day === result.markers.dayFiveIndex,
    isEvaluationEnd: result.markers.dayFiveComplete === false && day.day === result.markers.dayFiveIndex,
  }));
}

export function sortedFailureModes(result) {
  return [...result.failureModeRanking].sort((a, b) => b.count - a.count || a.mode.localeCompare(b.mode));
}

function formatCheckHour(hour) {
  return `${String(hour).padStart(2, "0")}:00`;
}

export function describeCheckIns(plan) {
  return plan.checkIns
    .map((check) => `${formatCheckHour(check.hour)} by ${check.channel === "knock" ? "neighbour knock" : check.channel}`)
    .join(" and ");
}

export function calendarPlanRows(result) {
  const checkingEndDay = result.plan.stopAtThaw ? result.markers.thawDay : result.markers.dayFiveIndex;
  const checkDescription = describeCheckIns(result.plan);
  return result.daily.map((day) => {
    const markers = [];
    if (day.day === result.markers.coldestDay) markers.push("coldest day");
    if (result.markers.thawObserved !== false && day.day === result.markers.thawDay) markers.push("ice starts melting");
    if (result.markers.thawObserved === false && day.day === result.markers.thawDay) markers.push("end of available weather — no thaw shown");
    if (result.markers.dayFiveComplete !== false && day.day === result.markers.dayFiveIndex) markers.push("Day Five check-again day");
    if (result.markers.dayFiveComplete === false && day.day === result.markers.dayFiveIndex) markers.push("end of available weather");
    if (day.day === result.markers.peakNeedDay) markers.push("modelled peak-need day");
    return {
      day: day.day,
      date: formatIsoDate(day.date),
      marker: markers.length ? markers.join(" · ") : "",
      action: day.day <= checkingEndDay
        ? `Check at ${checkDescription}. If there is no reply, follow the ladder below.`
        : "Close the loop and note what happened",
    };
  });
}

export function capacityCaption(result) {
  const capacity = result.capacityAudit.capacityPerDay;
  return `${capacity} routine visit${capacity === 1 ? "" : "s"} available per day`;
}

export function reliabilityRows(stopResult, continueResult) {
  return [
    {
      key: "stop",
      label: "Stop checking at the thaw",
      result: stopResult,
    },
    {
      key: "continue",
      label: "Continue checking to Day Five",
      result: continueResult,
    },
  ];
}

export function deriveWeakestLink(result, plan) {
  const top = sortedFailureModes(result)[0];
  if (!top || top.count === 0) {
    return {
      mode: "none",
      title: "No dominant failure mode",
      explanation: "No failure events were modelled, so there is no weakest link to fix.",
      change: null,
    };
  }
  if (top.mode === "capacity") {
    return {
      mode: top.mode,
      title: "Add one routine visit slot",
      explanation: "The most common break is the visit queue filling up. The transparent rule is to add one visit per day and re-run the same seeded freeze.",
      change: { type: "capacity", amount: 1 },
    };
  }
  if (top.mode === "delayedEscalation") {
    return {
      mode: top.mode,
      title: "Escalate sooner",
      explanation: "The most common break is late escalation. The transparent rule is to shorten every escalation delay to two hours and re-run the same seeded freeze.",
      change: { type: "escalation-delay", hours: 2 },
    };
  }
  if (top.mode === "unavailableNeighbour") {
    return {
      mode: top.mode,
      title: "Try a call before the neighbour knock",
      explanation: "The most common break is the neighbour being unavailable. The transparent rule is to put a call before the knock, while keeping the visit as the final step.",
      change: { type: "escalation-order", order: ["call", "knock"] },
    };
  }
  if (top.mode === "missedReply" || top.mode === "deadBattery") {
    const hasText = plan.checkIns.some((check) => check.channel === "text");
    return {
      mode: top.mode,
      title: hasText ? "Turn the first text into a call" : "Add an early morning call",
      explanation: hasText
        ? "The most common break is phone contact not being answered. The transparent rule is to make the first text check a call instead, then re-run the same seeded freeze."
        : "The most common break is phone contact not being answered. The transparent rule is to add one early call, then re-run the same seeded freeze.",
      change: hasText ? { type: "first-text-to-call" } : { type: "add-call", hour: 7 },
    };
  }
  return {
    mode: top.mode,
    title: "Keep checking one day longer",
    explanation: "No specific rule matches the top failure mode, so the fallback rule is to extend checking by one day.",
    change: { type: "extend", days: 1 },
  };
}


export function splitCheckInsForForm(checkIns) {
  const sorted = [...checkIns].sort((a, b) => a.hour - b.hour);
  const suggestedExtras = sorted.filter((check) => check.addedBySuggestion);
  const core = sorted.filter((check) => !check.addedBySuggestion);
  if (suggestedExtras.length > 0 && core.length >= 2) {
    return {
      morning: core[0],
      evening: core[core.length - 1],
      extras: [...suggestedExtras, ...core.slice(1, -1)].sort((a, b) => a.hour - b.hour),
    };
  }
  if (sorted.length <= 2) {
    return { morning: sorted[0] || null, evening: sorted[1] || null, extras: [] };
  }
  return {
    morning: sorted[0],
    evening: sorted[sorted.length - 1],
    extras: sorted.slice(1, -1),
  };
}

export function mergeVisibleCheckIns(morning, evening, extras = []) {
  const seen = new Set();
  return [morning, evening, ...extras]
    .filter(Boolean)
    .filter((check) => {
      const key = `${check.hour}|${check.channel}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => a.hour - b.hour);
}

export function applyWeakestLinkChange(plan, change) {
  const next = structuredClone(plan);
  if (!change) return next;
  if (change.type === "capacity") {
    next.visitCapacityPerDay += change.amount;
  } else if (change.type === "escalation-delay") {
    next.escalation = next.escalation.map((step) => ({ ...step, delayHours: Math.max(change.hours, step.delayHours / 2) }));
  } else if (change.type === "escalation-order") {
    const visit = next.escalation.filter((step) => step.channel === "visit");
    const delays = next.escalation.map((step) => step.delayHours);
    next.escalation = [
      { channel: change.order[0], delayHours: delays[0] || 2 },
      { channel: change.order[1], delayHours: delays[1] || 4 },
      ...(visit.length ? visit : [{ channel: "visit", delayHours: delays[2] || 6 }]),
    ];
  } else if (change.type === "first-text-to-call") {
    const index = next.checkIns.findIndex((check) => check.channel === "text");
    if (index >= 0) next.checkIns[index] = { ...next.checkIns[index], channel: "call" };
  } else if (change.type === "add-call") {
    next.checkIns = [...next.checkIns, { hour: change.hour, channel: "call", addedBySuggestion: true }].sort((a, b) => a.hour - b.hour);
  } else if (change.type === "extend") {
    next.continueUntilDay += change.days;
  }
  return next;
}

export function improvementDelta(before, after) {
  const stillBefore = before.highlighted.stillUnvisitedDayFive;
  const stillAfter = after.highlighted.stillUnvisitedDayFive;
  const foundBefore = before.foundWithin24h;
  const foundAfter = after.foundWithin24h;
  const stillAvailable = Number.isFinite(stillBefore) && Number.isFinite(stillAfter);
  return {
    stillBefore,
    stillAfter,
    stillDelta: stillAvailable ? stillBefore - stillAfter : null,
    foundBefore,
    foundAfter,
    foundDelta: foundAfter - foundBefore,
    plainEnglish: stillAvailable
      ? `After the suggested change, Mrs A is still unvisited in ${formatPercent(stillAfter)} of need episodes, compared with ${formatPercent(stillBefore)} before. Found within 24 hours moves from ${formatPercent(foundBefore)} to ${formatPercent(foundAfter)}.`
      : `Day Five outcomes are unavailable because the weather input ends too soon. Found within 24 hours moves from ${formatPercent(foundBefore)} to ${formatPercent(foundAfter)}.`,
  };
}
