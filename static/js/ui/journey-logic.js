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
  const absolute = stop - cont;
  const relative = stop > 0 ? absolute / stop : 0;
  const stopCount = stopResult.highlighted.stillUnvisitedDayFiveCount;
  const continueCount = continueResult.highlighted.stillUnvisitedDayFiveCount;
  const needCount = continueResult.highlighted.needEpisodes;
  return {
    stop,
    continue: cont,
    absolute,
    relative,
    stopCount,
    continueCount,
    needCount,
    plainEnglish: `Across ${needCount} simulated cold snaps where Mrs A needs a visit, continuing checks to Day Five leaves ${continueCount} still unvisited (${formatPercent(cont)}), compared with ${stopCount} (${formatPercent(stop)}) when checks stop at the thaw — an absolute reduction of ${formatPercent(absolute)}.`,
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
    isThaw: day.day === result.markers.thawDay,
    isPeakNeed: day.day === result.markers.peakNeedDay,
    isDayFive: day.day === result.markers.dayFiveIndex,
  }));
}

export function sortedFailureModes(result) {
  return [...result.failureModeRanking].sort((a, b) => b.count - a.count || a.mode.localeCompare(b.mode));
}

export function calendarPlanRows(result) {
  return result.daily.map((day) => {
    const markers = [];
    if (day.day === result.markers.coldestDay) markers.push("coldest day");
    if (day.day === result.markers.thawDay) markers.push("ice starts melting");
    if (day.day === result.markers.dayFiveIndex) markers.push("Day Five check-again day");
    if (day.day === result.markers.peakNeedDay) markers.push("modelled peak-need day");
    return {
      day: day.day,
      date: formatIsoDate(day.date),
      marker: markers.length ? markers.join(" · ") : "",
      action: day.day <= result.markers.thawDay
        ? "Check as planned"
        : day.day <= result.markers.dayFiveIndex
          ? "Keep checking — risk can lag behind the thaw"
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
