import { runMonteCarlo, defaultPlan, HOUSEHOLD_STATES } from "../sim/engine.js";
import { generateStreet } from "../sim/street.js";
import { bundledSampleWeather } from "../sim/weather-scenarios.js";
import { createStreetRenderer } from "../render/street-canvas.js";
import { PARAMS } from "../sim/params.js";
import {
  FAILURE_MODE_LABELS,
  buildTimeline,
  calendarPlanRows,
  capacityCaption,
  deriveAbDelta,
  formatIsoDate,
  formatPercent,
  frameForDay,
  reliabilityRows,
  sortedFailureModes,
  deriveWeakestLink,
  applyWeakestLinkChange,
  improvementDelta,
  stateSummary,
  splitCheckInsForForm,
  mergeVisibleCheckIns,
} from "./journey-logic.js";

const DEMO_SEED = "dayfive-demo";
const RUN_COUNT = 1000;

const elements = {
  canvas: document.querySelector("#streetCanvas"),
  stopCanvas: document.querySelector("#stopStreetCanvas"),
  continueCanvas: document.querySelector("#continueStreetCanvas"),
  stopCanvasAlt: document.querySelector("#stopCanvasAlt"),
  continueCanvasAlt: document.querySelector("#continueCanvasAlt"),
  moduleStatus: document.querySelector("#moduleStatus"),
  form: document.querySelector("#planForm"),
  runButton: document.querySelector("#runButton"),
  printButton: document.querySelector("#printButton"),
  skipRunButton: document.querySelector("#skipRunButton"),
  runCounter: document.querySelector("#runCounter"),
  runCanvas: document.querySelector("#runStreetCanvas"),
  planInstrument: document.querySelector(".plan-instrument"),
  planSummary: document.querySelector("#planSummary"),
  planTimeline: document.querySelector("#planTimeline"),
  planDecision: document.querySelector("#planDecision"),
  scheduleFeedback: document.querySelector("#scheduleFeedback"),
  escalationFeedback: document.querySelector("#escalationFeedback"),
  capacityFeedback: document.querySelector("#capacityFeedback"),
  playPause: document.querySelector("#playPause"),
  dayScrub: document.querySelector("#dayScrub"),
  dayOutput: document.querySelector("#dayOutput"),
  stateText: document.querySelector("#stateText"),
  results: document.querySelector("#results"),
  runMeta: document.querySelector("#runMeta"),
  statusMessage: document.querySelector("#statusMessage"),
  abRows: document.querySelector("#abRows"),
  deltaCard: document.querySelector("#deltaCard"),
  timeline: document.querySelector("#timeline"),
  failureList: document.querySelector("#failureList"),
  extraCheckIns: document.querySelector("#extraCheckIns"),
  printRows: document.querySelector("#printRows"),
  printEscalationSteps: document.querySelector("#printEscalationSteps"),
  printProvenance: document.querySelector("#printProvenance"),
  postcodeForm: document.querySelector("#postcodeForm"),
  postcodeInput: document.querySelector("#postcodeInput"),
  postcodeStatus: document.querySelector("#postcodeStatus"),
  backToSample: document.querySelector("#backToSample"),
  contextPanels: document.querySelector("#contextPanels"),
  weatherPanel: document.querySelector("#weatherPanel"),
  ukhsaPanel: document.querySelector("#ukhsaPanel"),
  warmSpacesPanel: document.querySelector("#warmSpacesPanel"),
  resultsProvenance: document.querySelector("#resultsProvenance"),
  provenanceDock: document.querySelector(".provenance-dock"),
  replayButton: document.querySelector("#replayButton"),
  replayBackButton: document.querySelector("#replayBackButton"),
  replayPanel: document.querySelector("#replayPanel"),
  weakestLink: document.querySelector("#weakestLink"),
  paramCounts: document.querySelector("#paramCounts"),
  textSizeToggle: document.querySelector("#textSizeToggle"),
  stateLive: document.querySelector("#stateLive"),
};

const street = generateStreet({ seed: `${DEMO_SEED}:street` });
const sampleWeather = bundledSampleWeather();
const renderer = createStreetRenderer(elements.canvas, { street });
const stopRenderer = elements.stopCanvas ? createStreetRenderer(elements.stopCanvas, { street }) : null;
const continueRenderer = elements.continueCanvas ? createStreetRenderer(elements.continueCanvas, { street }) : null;
const runRenderer = elements.runCanvas ? createStreetRenderer(elements.runCanvas, { street }) : null;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let latest = null;
let activeWeather = sampleWeather;
let activePlace = null;
let currentFrameDay = 0;
let playTimer = null;
let replayArchive = null;
let liveWeatherModule = null;
let panelsModule = null;
let lastStateAnnouncement = 0;

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function initialStates() {
  return Object.fromEntries(street.households.map((household) => [household.id, HOUSEHOLD_STATES.OK]));
}

function renderStreetFrame(day) {
  currentFrameDay = Math.max(0, Number(day) || 0);
  let states = initialStates();
  let stopStates = initialStates();
  let continueStates = initialStates();
  let dateLabel = "before the freeze";
  if (latest) {
    const frame = frameForDay(latest.selected.representative, currentFrameDay);
    states = frame.states;
    stopStates = frameForDay(latest.stop.representative, currentFrameDay).states;
    continueStates = frameForDay(latest.cont.representative, currentFrameDay).states;
    const weatherDay = latest.weather.daily[Math.min(currentFrameDay, latest.weather.daily.length - 1)];
    dateLabel = weatherDay ? formatIsoDate(weatherDay.date) : `day ${currentFrameDay}`;
  }
  elements.dayOutput.value = `Day ${currentFrameDay} · ${dateLabel}`;
  const frameLabel = `Day ${currentFrameDay} · ${dateLabel}`;
  renderer.render({
    states,
    day: currentFrameDay,
    label: frameLabel,
  });
  stopRenderer?.render({ states: stopStates, day: currentFrameDay, label: frameLabel });
  continueRenderer?.render({ states: continueStates, day: currentFrameDay, label: frameLabel });
  if (latest) {
    elements.stopCanvasAlt.textContent = `${frameLabel} when checking stops at the thaw: ${stateSummary(stopStates)}.`;
    elements.continueCanvasAlt.textContent = `${frameLabel} when checking continues to Day Five: ${stateSummary(continueStates)}.`;
  }
  const summary = `Day ${currentFrameDay}: ${stateSummary(states)}.`;
  elements.stateText.textContent = summary;
  const now = performance.now();
  if (now - lastStateAnnouncement > 700 || currentFrameDay === Number(elements.dayScrub.max)) {
    elements.stateLive.textContent = summary;
    lastStateAnnouncement = now;
  }
}

function stopPlaying() {
  if (playTimer) window.clearInterval(playTimer);
  playTimer = null;
  elements.playPause.textContent = "Play";
}

function startPlaying() {
  if (!latest) return;
  stopPlaying();
  if (currentFrameDay >= Number(elements.dayScrub.max)) {
    elements.dayScrub.value = "0";
    renderStreetFrame(0);
  }
  elements.playPause.textContent = "Pause";
  playTimer = window.setInterval(() => {
    if (currentFrameDay >= Number(elements.dayScrub.max)) {
      stopPlaying();
      return;
    }
    const nextDay = currentFrameDay + 1;
    elements.dayScrub.value = String(nextDay);
    renderStreetFrame(nextDay);
  }, 900);
}

function readPlanFromForm() {
  const base = defaultPlan();
  const extraCheckIns = [...document.querySelectorAll("[data-extra-check]")].map((row) => ({
    hour: Number(row.querySelector("[data-extra-hour]").value),
    channel: row.querySelector("[data-extra-channel]").value,
    ...(row.hasAttribute("data-added-by-suggestion") ? { addedBySuggestion: true } : {}),
  }));
  const delay = Number(document.querySelector("#escalationDelay").value);
  const order = document.querySelector("#escalationOrder").value === "knock-call"
    ? ["knock", "call"]
    : ["call", "knock"];
  const selectedPolicy = document.querySelector('input[name="checkingPolicy"]:checked')?.value || "continue";
  return {
    ...base,
    checkIns: mergeVisibleCheckIns(
      {
        hour: Number(document.querySelector("#morningHour").value),
        channel: document.querySelector("#morningChannel").value,
      },
      {
        hour: Number(document.querySelector("#eveningHour").value),
        channel: document.querySelector("#eveningChannel").value,
      },
      extraCheckIns,
    ),
    escalation: [
      { channel: order[0], delayHours: delay },
      { channel: order[1], delayHours: delay * 2 },
      { channel: "visit", delayHours: delay * 3 },
    ],
    visitCapacityPerDay: Number(document.querySelector("#capacity").value),
    stopAtThaw: selectedPolicy === "stop",
    selectedPolicy,
  };
}

function policyResult(plan, stopAtThaw) {
  return runMonteCarlo({
    street,
    weather: activeWeather,
    plan,
    policy: { stopAtThaw },
    runs: RUN_COUNT,
    seed: DEMO_SEED,
  });
}

function workerPolicyResult(plan, stopAtThaw) {
  return new Promise((resolve, reject) => {
    let worker;
    try {
      worker = new Worker(new URL("./simulation-worker.js", import.meta.url), { type: "module" });
    } catch (error) {
      reject(error);
      return;
    }
    const timeout = window.setTimeout(() => {
      worker.terminate();
      reject(new Error("simulation worker timed out"));
    }, 15000);
    worker.addEventListener("message", (event) => {
      window.clearTimeout(timeout);
      worker.terminate();
      if (event.data.error) reject(new Error(event.data.error));
      else resolve(event.data.result);
    }, { once: true });
    worker.addEventListener("error", () => {
      window.clearTimeout(timeout);
      worker.terminate();
      reject(new Error("simulation worker failed"));
    }, { once: true });
    worker.postMessage({
      weather: activeWeather,
      plan,
      stopAtThaw,
      runs: RUN_COUNT,
      seed: DEMO_SEED,
      streetSeed: `${DEMO_SEED}:street`,
    });
  });
}

async function pairedPolicyResults(plan) {
  if (!window.Worker) return [policyResult(plan, true), policyResult(plan, false)];
  try {
    const results = await Promise.all([
      workerPolicyResult(plan, true),
      workerPolicyResult(plan, false),
    ]);
    window.__parallelSimulation = true;
    return results;
  } catch (error) {
    window.__parallelSimulation = `fallback: ${error.message}`;
    return [policyResult(plan, true), policyResult(plan, false)];
  }
}


function animatePercentText(element) {
  if (!element || reducedMotion) return;
  const finalText = element.textContent.trim();
  const match = finalText.match(/^(\d+(?:\.\d+)?)%$/);
  if (!match) return;
  const finalValue = Number(match[1]);
  const duration = 620;
  const started = performance.now();
  function tick(now) {
    const progress = Math.min(1, (now - started) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    element.textContent = `${(finalValue * eased).toFixed(1)}%`;
    if (progress < 1) window.requestAnimationFrame(tick);
  }
  element.textContent = "0.0%";
  window.requestAnimationFrame(tick);
}

function renderFreezeProgress(progress) {
  const maxDay = Math.max(1, Number(elements.dayScrub.max) || 11);
  const frameDay = Math.min(maxDay, Math.floor(progress * maxDay));
  const frame = {
    states: initialStates(),
    day: frameDay,
    label: `Freezing · ${Math.round(progress * RUN_COUNT).toLocaleString("en-GB")} of ${RUN_COUNT.toLocaleString("en-GB")} paired streets`,
  };
  renderer.render(frame);
  stopRenderer?.render(frame);
  continueRenderer?.render(frame);
  runRenderer?.render(frame);
}

function startRunCounter() {
  if (reducedMotion) return { done: Promise.resolve(), stop() {} };
  const counter = elements.runCounter;
  const skip = elements.skipRunButton;
  counter.hidden = false;
  skip.hidden = false;
  if (elements.runCanvas) elements.runCanvas.hidden = false;
  elements.planInstrument?.classList.add("is-running");
  elements.form?.classList.add("is-running");
  counter.textContent = "0";
  elements.statusMessage.textContent = "Freezing paired streets under each policy. Skip shows the seeded result as soon as the worker finishes.";
  const duration = 520;
  const started = performance.now();
  let timer = null;
  let resolveDone;
  const done = new Promise((resolve) => {
    resolveDone = resolve;
  });
  const finish = () => {
    if (timer) window.clearInterval(timer);
    timer = null;
    counter.textContent = RUN_COUNT.toLocaleString("en-GB");
    renderFreezeProgress(1);
    resolveDone();
  };
  const onSkip = () => finish();
  skip.addEventListener("click", onSkip, { once: true });
  timer = window.setInterval(() => {
    const progress = Math.min(1, (performance.now() - started) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    counter.textContent = Math.round(RUN_COUNT * eased).toLocaleString("en-GB");
    renderFreezeProgress(eased);
    if (progress >= 1) finish();
  }, 40);
  renderFreezeProgress(0);
  return {
    done,
    stop() {
      if (timer) window.clearInterval(timer);
      skip.removeEventListener("click", onSkip);
      skip.hidden = true;
      counter.hidden = true;
      if (elements.runCanvas) elements.runCanvas.hidden = true;
      elements.planInstrument?.classList.remove("is-running");
      elements.form?.classList.remove("is-running");
    },
  };
}

function hourLabel(hour) {
  return `${String(hour).padStart(2, "0")}:00`;
}

function updatePlanSummary() {
  if (!elements.planSummary) return;
  const plan = readPlanFromForm();
  const checks = [...plan.checkIns].sort((a, b) => a.hour - b.hour);
  const delay = plan.escalation[0]?.delayHours || 2;
  const escalationNames = { call: "call", knock: "neighbour knock", text: "text", visit: "visit" };
  const escalationText = plan.escalation.map((step) => `${escalationNames[step.channel] || step.channel} after ${step.delayHours}h`).join(" · ");
  elements.planSummary.innerHTML = [
    ...checks.map((check, index) => `<li><strong>${hourLabel(check.hour)} ${escapeHtml(check.channel)}</strong><span>${index === 0 ? "First scheduled contact with Mrs A." : "Scheduled repeat contact."}</span></li>`),
    `<li><strong>No reply ladder</strong><span>${escapeHtml(escalationText)}. A reply before the cutoff still arranges the visit.</span></li>`,
    `<li><strong>${plan.visitCapacityPerDay} routine visits/day</strong><span>Extra demand queues behind earlier visits.</span></li>`,
    `<li><strong>${plan.selectedPolicy === "stop" ? "Stop at thaw" : "Continue to Day Five"}</strong><span>${plan.selectedPolicy === "stop" ? "New routine escalation ends when the ice melts." : "Checking continues through the lagged-risk day."}</span></li>`,
  ].join("");
  const checkHours = new Set(checks.map((check) => check.hour));
  const escalationHours = new Set();
  for (const check of checks) {
    for (const step of plan.escalation) {
      const hour = (check.hour + step.delayHours) % 24;
      escalationHours.add(hour);
    }
  }
  elements.planTimeline.innerHTML = Array.from({ length: 24 }, (_, hour) => {
    const classes = [];
    const parts = [];
    if (escalationHours.has(hour)) {
      classes.push("plan-escalation");
      parts.push("escalation step");
    }
    if (checkHours.has(hour)) {
      classes.push("plan-check");
      parts.push("scheduled check");
    }
    if (hour >= 9 && hour < 17 && plan.visitCapacityPerDay > 0) {
      classes.push("plan-capacity");
      parts.push("routine visit hours");
    }
    const label = parts.length ? `${hourLabel(hour)} · ${parts.join(" + ")}` : hourLabel(hour);
    return `<span class="${classes.join(" ")}" title="${label}"></span>`;
  }).join("");
  elements.planDecision.textContent = plan.selectedPolicy === "stop"
    ? `Current choice: check-ins at ${checks.map((check) => hourLabel(check.hour)).join(" and ")}, then stop new routine escalation after the thaw. The comparison will test what that costs Mrs A on Day Five.`
    : `Current choice: check-ins at ${checks.map((check) => hourLabel(check.hour)).join(" and ")}, with routine escalation continuing to Day Five.`;
  if (elements.scheduleFeedback) {
    elements.scheduleFeedback.textContent = `Scheduled contact: ${checks.map((check) => `${hourLabel(check.hour)} by ${check.channel}`).join(" · ")}.`;
  }
  if (elements.escalationFeedback) {
    elements.escalationFeedback.textContent = `If there is no reply: ${escalationText}.`;
  }
  if (elements.capacityFeedback) {
    elements.capacityFeedback.textContent = `${plan.visitCapacityPerDay} routine visits each day · ${plan.selectedPolicy === "stop" ? "stop new escalation at thaw" : "continue checking to Day Five"}.`;
  }
}

function resultCell(value) {
  return `<strong>${escapeHtml(value)}</strong><span class="badge badge-modelled">MODELLED</span>`;
}

function renderComparison(stop, cont) {
  const rows = reliabilityRows(stop, cont).map(({ key, label, result }) => {
    const dayFiveDetail = Number.isFinite(result.highlighted.stillUnvisitedDayFiveCount)
      ? `${result.highlighted.stillUnvisitedDayFiveCount} of ${result.highlighted.needEpisodes} cold snaps where Mrs A needs a visit`
      : "weather ends before the modelled Day Five outcome day";
    return `
    <tr data-policy="${key}">
      <th scope="row">${escapeHtml(label)}</th>
      <td data-label="Found in 4h">${resultCell(formatPercent(result.foundWithin4h))}<br><span class="small-text">of need episodes</span></td>
      <td data-label="Found in 12h">${resultCell(formatPercent(result.foundWithin12h))}<br><span class="small-text">of need episodes</span></td>
      <td data-label="Found in 24h">${resultCell(formatPercent(result.foundWithin24h))}<br><span class="small-text">of need episodes</span></td>
      <td data-label="Still unvisited on Day Five">${resultCell(formatPercent(result.highlighted.stillUnvisitedDayFive))}<br><span class="small-text">${escapeHtml(dayFiveDetail)}</span></td>
    </tr>
  `;
  }).join("");
  elements.abRows.innerHTML = rows;
  elements.abRows.querySelectorAll("td strong").forEach(animatePercentText);

  const delta = deriveAbDelta(stop, cont);
  elements.deltaCard.innerHTML = delta.available ? `
    <strong><span class="delta-number">${escapeHtml(formatPercent(delta.absolute))}</span><span class="delta-label">fewer left unvisited when checks continue</span></strong>
    <p>${escapeHtml(delta.plainEnglish)}</p>
    <p><span class="badge badge-modelled">MODELLED</span> Paired seeds: same weather, households, and failure streams. Only the checking policy changes.</p>
  ` : `
    <strong>Day Five comparison not available</strong>
    <p>${escapeHtml(delta.plainEnglish)}</p>
    <p><span class="badge badge-modelled">MODELLED</span> Paired seeds still use the same weather, households, and failure streams inside the available horizon.</p>
  `;
  animatePercentText(elements.deltaCard.querySelector(".delta-number"));
}

function markerLabels(day) {
  const markers = [];
  if (day.isColdest) markers.push(["coldest", "coldest day"]);
  if (day.isThaw) markers.push(["thaw", "ice starts melting"]);
  if (day.isNoThawEnd) markers.push(["thaw", "no thaw shown"]);
  if (day.isDayFive) markers.push(["dayfive", "Day Five"]);
  if (day.isEvaluationEnd) markers.push(["dayfive", "end of weather"]);
  if (day.isPeakNeed) markers.push(["peak", "modelled peak need"]);
  return markers;
}

function renderTimeline(result) {
  const timeline = buildTimeline(result);
  const maxDemand = Math.max(...timeline.map((day) => day.demand), 1);
  elements.timeline.innerHTML = timeline.map((day) => {
    const width = Math.max(2, Math.round((day.demand / maxDemand) * 100));
    const markers = markerLabels(day).map(([className, label]) => `<span class="timeline-marker ${className}">${label}</span>`).join("");
    return `
      <div class="timeline-day">
        <span class="timeline-date">${escapeHtml(day.label)}</span>
        <span class="timeline-bar" aria-hidden="true"><span style="width:${width}%"></span></span>
        <span class="timeline-meta">
          ${markers}
          <span>${day.demand.toFixed(1)} modelled needs so far</span>
          <span>${day.unvisited.toFixed(1)} still unvisited</span>
          <span class="badge badge-modelled">MODELLED</span>
        </span>
      </div>
    `;
  }).join("");
}

function renderFailures(result) {
  const modes = sortedFailureModes(result);
  elements.failureList.innerHTML = modes.map((item) => `
    <li>
      <strong>${escapeHtml(FAILURE_MODE_LABELS[item.mode] || item.mode)}</strong>
      ${item.count.toLocaleString("en-GB")} modelled failure events · ${formatPercent(item.perNeedEpisode)} per need episode
      <span class="badge badge-modelled">MODELLED</span>
    </li>
  `).join("");
}

function renderWeakestLink(result, plan) {
  const suggestion = deriveWeakestLink(result, plan);
  latest.suggestion = suggestion;
  const improvement = latest.improvement;
  elements.weakestLink.innerHTML = `
    <strong>Weakest link: ${escapeHtml(FAILURE_MODE_LABELS[suggestion.mode] || "none dominant")}</strong>
    <p>${escapeHtml(suggestion.explanation)}</p>
    ${suggestion.change ? `<button type="button" class="secondary" data-apply-weakest>${escapeHtml(suggestion.title)} and re-run</button>` : ""}
    ${improvement ? `<p class="delta-note"><strong>${escapeHtml(improvement.suggestion.title)}</strong> — ${escapeHtml(improvement.delta.plainEnglish)}</p>` : ""}
  `;
}

function setSelectValue(selector, value) {
  const element = document.querySelector(selector);
  if ([...element.options].some((option) => option.value === String(value))) {
    element.value = String(value);
  }
}

function renderExtraCheckIns(checkIns) {
  const hours = Array.from({ length: 24 }, (_, hour) => hour);
  elements.extraCheckIns.innerHTML = checkIns.map((check, index) => `
    <div class="control-row" data-extra-check${check.addedBySuggestion ? ' data-added-by-suggestion="true"' : ""}>
      <label><span>Extra check ${index + 1}</span>
        <select data-extra-hour name="extraHour${index + 1}">
          ${hours.map((hour) => `<option value="${hour}"${hour === check.hour ? " selected" : ""}>${String(hour).padStart(2, "0")}:00</option>`).join("")}
        </select>
      </label>
      <label><span>Channel</span>
        <select data-extra-channel name="extraChannel${index + 1}">
          ${["text", "call", "knock"].map((channel) => `<option value="${channel}"${channel === check.channel ? " selected" : ""}>${channel === "knock" ? "neighbour knock" : channel}</option>`).join("")}
        </select>
      </label>
      <button type="button" class="secondary" data-remove-extra>Remove extra check</button>
    </div>
  `).join("");
}

function syncPlanToForm(plan) {
  const visible = splitCheckInsForForm(plan.checkIns);
  renderExtraCheckIns(visible.extras);
  if (visible.morning) {
    setSelectValue("#morningHour", visible.morning.hour);
    document.querySelector("#morningChannel").value = visible.morning.channel;
  }
  if (visible.evening) {
    setSelectValue("#eveningHour", visible.evening.hour);
    document.querySelector("#eveningChannel").value = visible.evening.channel;
  }
  document.querySelector("#capacity").value = String(plan.visitCapacityPerDay);
  const firstDelay = plan.escalation[0]?.delayHours;
  if ([2, 4, 6].includes(firstDelay)) document.querySelector("#escalationDelay").value = String(firstDelay);
  const order = plan.escalation.slice(0, 2).map((step) => step.channel).join("-");
  if (order === "call-knock" || order === "knock-call") document.querySelector("#escalationOrder").value = order;
  updatePlanSummary();
}

async function applySuggestionAndRerun() {
  if (!latest?.suggestion?.change) return;
  const before = latest.selected;
  const improvedPlan = applyWeakestLinkChange(latest.plan, latest.suggestion.change);
  syncPlanToForm(improvedPlan);
  elements.statusMessage.textContent = "Re-running the same seeded freeze with the suggested change…";
  const [stop, cont] = await pairedPolicyResults(improvedPlan);
  const improvedSelected = improvedPlan.selectedPolicy === "stop" ? stop : cont;
  latest = {
    stop,
    cont,
    selected: improvedSelected,
    plan: improvedPlan,
    weather: activeWeather,
    improvement: {
      suggestion: latest.suggestion,
      delta: improvementDelta(before, improvedSelected),
    },
  };
  elements.statusMessage.textContent = "Suggested change applied and re-run with the same seed. Numbers remain modelled stress-test outcomes.";
  renderAllResults();
}

function renderReplayPanel(result) {
  if (!replayArchive || activeWeather !== replayArchive) {
    elements.replayPanel.hidden = true;
    return;
  }
  const windows = replayArchive.documentedWindows.map((window) => `
    <li>${escapeHtml(window.label)}, ${escapeHtml(formatIsoDate(window.startDate))}–${escapeHtml(formatIsoDate(window.endDate))}: <a href="${escapeHtml(window.sourceUrl)}" target="_blank" rel="noreferrer">${escapeHtml(window.source)}</a></li>
  `).join("");
  const limitations = replayArchive.limitations.map((limitation) => `<li>${escapeHtml(limitation)}</li>`).join("");
  const truncation = result.markers.peakNeedDay === activeWeather.daily.length - 1
    ? "<li>The modelled peak lands on the final bundled archive day, so the consequence tail is truncated; treat exact end-of-window timing cautiously.</li>"
    : "";
  elements.replayPanel.hidden = false;
  elements.replayPanel.innerHTML = `
    <h3><span class="badge badge-official">OFFICIAL</span> December 2022 weather replay · <span class="badge badge-modelled">MODELLED</span> households</h3>
    <p>${escapeHtml(replayArchive.source)}. Bundled ${escapeHtml(replayArchive.fetchedAt)} for ${escapeHtml(replayArchive.place)}.</p>
    <p><span class="badge badge-modelled">MODELLED</span> Coldest day ${escapeHtml(result.markers.coldestDate)}, thaw ${escapeHtml(result.markers.thawDate)}, modelled peak need ${escapeHtml(result.markers.peakNeedDate)}.</p>
    <h4>Documented windows</h4>
    <ul>${windows}</ul>
    <h4>Limits that matter</h4>
    <ul>${limitations}${truncation}</ul>
  `;
}

async function runReplay() {
  if (!replayArchive) {
    elements.replayPanel.hidden = false;
    elements.replayPanel.innerHTML = "<p>Loading the bundled December 2022 weather…</p>";
    replayArchive = (await import("../data/dec2022-archive.js")).DEC2022_ARCHIVE;
  }
  activeWeather = replayArchive;
  activePlace = null;
  updateProvenanceDock();
  elements.replayBackButton.hidden = false;
  elements.contextPanels.hidden = true;
  elements.replayPanel.hidden = false;
  elements.replayPanel.innerHTML = "<p>Running the same seeded plan through bundled December 2022 weather…</p>";
  elements.runButton.click();
}

function renderCalendar(result, plan) {
  const rows = calendarPlanRows(result);
  elements.printRows.innerHTML = rows.map((row) => `
    <tr class="${/Day Five|ice starts melting|thaw/i.test(row.marker || "") ? "print-key-day" : ""}">
      <td>Day ${row.day}<br>${escapeHtml(row.date)}</td>
      <td>${escapeHtml(row.marker || "cold snap watch")}</td>
      <td>${escapeHtml(row.action)}</td>
    </tr>
  `).join("");
  const weatherLabel = result.provenance === "LIVE"
    ? `LIVE weather for ${result.place}, fetched ${result.fetchedAt}`
    : result.provenance === "OFFICIAL"
      ? "OFFICIAL ERA5 December 2022 archive weather, bundled for replay"
      : "SAMPLE bundled fictional weather";
  const channelLabels = { text: "text", call: "call", knock: "ask the nominated neighbour to knock", visit: "arrange a visit" };
  const thawCutoffNote = plan.stopAtThaw
    ? [result.markers.thawObserved === false
      ? `<li>For routine check-in escalation only — never for 999, NHS 111, or 105 — no thaw is shown in the available weather. The planner uses the end of the available weather (${escapeHtml(formatIsoDate(result.markers.thawDate))}) as the cutoff, but that is not an observed thaw.</li>`
      : `<li>For routine check-in escalation only — never for 999, NHS 111, or 105 — you chose to stop new escalation after the thaw day (${escapeHtml(formatIsoDate(result.markers.thawDate))}). Use the plan steps below only when they fall before the end of that day; a reply before the cutoff still arranges the visit.</li>`]
    : [];
  elements.printEscalationSteps.innerHTML = [
    ...thawCutoffNote,
    ...plan.escalation.map((step) => `<li>${plan.stopAtThaw ? "If it is still before the cutoff and" : "If"} there is still no reply ${escapeHtml(String(step.delayHours))} hours after the missed check-in, ${escapeHtml(channelLabels[step.channel] || step.channel)}.</li>`),
    "<li>For medical advice that is not an emergency, call NHS 111.</li>",
    "<li>In an emergency, call 999.</li>",
    "<li>For a power cut, call 105.</li>",
  ].join("");
  elements.printProvenance.textContent = `Provenance: SAMPLE fictional street; ${weatherLabel}; MODELLED plan stress test. Plan uses ${capacityCaption(result)}. Generated in the browser; no personal data is stored by this app. In an emergency call 999; for non-emergency medical advice call 111; for power cuts call 105.`;
}

function renderAllResults() {
  const { stop, cont, selected, plan } = latest;
  elements.results.hidden = false;
  const weatherProvenance = latest.weather.provenance;
  elements.runMeta.textContent = `${RUN_COUNT.toLocaleString("en-GB")} paired runs per policy · seed ${DEMO_SEED} · ${street.householdCount} SAMPLE households · ${capacityCaption(selected)} · ${weatherProvenance} weather for ${latest.weather.place}.`;
  elements.resultsProvenance.textContent = `MODELLED results · ${weatherProvenance} weather`;
  elements.resultsProvenance.className = `badge badge-modelled`;
  renderComparison(stop, cont);
  renderTimeline(selected);
  renderFailures(selected);
  renderWeakestLink(selected, plan);
  renderCalendar(selected, plan);
  renderReplayPanel(selected);
  elements.dayScrub.max = String(latest.weather.daily.length - 1);
  elements.dayScrub.disabled = false;
  elements.playPause.disabled = false;
  elements.printButton.disabled = false;
  stopRenderer?.resize();
  continueRenderer?.resize();
  const initialFrameDay = reducedMotion ? Number(elements.dayScrub.max) : 0;
  const overviewFrameDay = reducedMotion ? initialFrameDay : Number(elements.dayScrub.max);
  elements.dayScrub.value = String(overviewFrameDay);
  renderStreetFrame(overviewFrameDay);
  updateDeltaCompact();
}

function formatCacheAge(ms) {
  if (!Number.isFinite(ms)) return "unknown age";
  const minutes = Math.round(ms / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} old`;
  const hours = Math.floor(minutes / 60);
  return `${hours} hour${hours === 1 ? "" : "s"} ${minutes % 60} minutes old`;
}

function updateProvenanceDock() {
  if (activeWeather.provenance === "LIVE") {
    if (elements.provenanceDock) elements.provenanceDock.innerHTML = `<span class="badge badge-live">LIVE</span> ${escapeHtml(activeWeather.place)}`;
  } else if (activeWeather.provenance === "OFFICIAL") {
    if (elements.provenanceDock) elements.provenanceDock.innerHTML = `<span class="badge badge-official">OFFICIAL</span> December 2022 weather replay · <span class="badge badge-sample">SAMPLE</span> households`;
  } else {
    if (elements.provenanceDock) elements.provenanceDock.innerHTML = `<span class="badge badge-sample">SAMPLE</span> bundled fictional street`;
  }
}

async function loadLiveModules() {
  if (!liveWeatherModule || !panelsModule) {
    [liveWeatherModule, panelsModule] = await Promise.all([
      import("../live/weather-live.js"),
      import("../live/panels.js"),
    ]);
  }
  return { liveWeatherModule, panelsModule };
}

function renderWeatherPanel(place, weather, cacheState, cacheAgeMs) {
  const imd = liveWeatherModule.imdContext(place);
  const firstDate = weather.daily[0]?.date || "unknown";
  const lastDate = weather.daily[weather.daily.length - 1]?.date || "unknown";
  const finiteDaily = weather.daily.filter((day) => Number.isFinite(day.tempMinC) && Number.isFinite(day.tempMaxC));
  const coldest = finiteDaily.reduce((lowest, day) => (day.tempMinC < lowest.tempMinC ? day : lowest), finiteDaily[0] || null);
  const mildest = finiteDaily.reduce((warmest, day) => (day.tempMaxC > warmest.tempMaxC ? day : warmest), finiteDaily[0] || null);
  const temperatureStrip = coldest && mildest ? `
    <div class="temp-strip" aria-label="Forecast temperature range">
      <div><span class="dot-number">${coldest.tempMinC.toFixed(1)}°</span><span class="metric-label">coldest night ${escapeHtml(formatIsoDate(coldest.date))}</span></div>
      <div><span class="dot-number">${mildest.tempMaxC.toFixed(1)}°</span><span class="metric-label">mildest day ${escapeHtml(formatIsoDate(mildest.date))}</span></div>
    </div>
  ` : "";
  elements.weatherPanel.innerHTML = `
    <h3><span class="badge badge-live">LIVE</span> Forecast weather</h3>
    <p>${escapeHtml(weather.place)}</p>
    <p>Fetched ${escapeHtml(weather.fetchedAt)} · ${escapeHtml(formatCacheAge(cacheAgeMs))}${cacheState === "live-fetch" ? "" : ` · ${escapeHtml(cacheState.replaceAll("-", " "))}`}</p>
    <p>Forecast covers ${escapeHtml(formatIsoDate(firstDate))} to ${escapeHtml(formatIsoDate(lastDate))}. Any model output remains a planning stress test, not a forecast of a person.</p>
    ${temperatureStrip}
    ${Array.isArray(weather.warnings) && weather.warnings.length ? `<p class="small-text">${escapeHtml(weather.warnings.join(" "))}</p>` : ""}
    <p><span class="badge badge-live">LIVE</span> ${escapeHtml(imd.message)}</p>
  `;
}

async function renderUkhsaPanel(place) {
  elements.ukhsaPanel.innerHTML = `<h3><span class="badge badge-official">OFFICIAL</span> Cold-health alert</h3><p>Checking the optional UKHSA panel…</p>`;
  const response = place.country === "England" ? await panelsModule.fetchUkhsaPanel() : null;
  const state = panelsModule.ukhsaPanelState(place, response);
  const link = state.officialUrl ? `<p><a href="${escapeHtml(state.officialUrl)}" target="_blank" rel="noreferrer">Open the official UKHSA cold-health alert page</a></p>` : "";
  const meta = state.checkedAt ? `<p class="small-text">Checked ${escapeHtml(state.checkedAt)}${state.refreshDate ? ` · source refreshed ${escapeHtml(state.refreshDate)}` : ""}</p>` : "";
  elements.ukhsaPanel.innerHTML = `
    <h3><span class="badge badge-official">OFFICIAL</span> Cold-health alert</h3>
    <p><strong>${escapeHtml(state.title)}</strong></p>
    <p>${escapeHtml(state.message)}</p>
    ${meta}
    ${link}
  `;
}

async function renderWarmSpacesPanel(place) {
  elements.warmSpacesPanel.innerHTML = `<h3><span class="badge badge-official">OFFICIAL</span> Nearby warm spaces</h3><p>Loading the bundled warm-space extract…</p>`;
  try {
    const bundle = await panelsModule.loadBundledWarmSpaces();
    const nearest = panelsModule.nearestWarmSpaces(bundle.places, place.latitude, place.longitude, 5);
    if (nearest.length === 0) throw new Error("empty warm-space extract");
    elements.warmSpacesPanel.innerHTML = `
      <h3><span class="badge badge-official">OFFICIAL</span> Nearby warm spaces</h3>
      <ol>
        ${nearest.map((space) => `<li><strong>${escapeHtml(space.title)}</strong><br>${escapeHtml(space.address)}<br>${space.distanceKm.toFixed(1)} km away · ${escapeHtml(space.hours)}</li>`).join("")}
      </ol>
      <p class="small-text">${escapeHtml(bundle.attribution)} Source updated ${escapeHtml(bundle.sourceLastModified || "unknown")}; bundled ${escapeHtml(bundle.bundledAt)}. Hours are shown as text only.</p>
    `;
  } catch {
    elements.warmSpacesPanel.innerHTML = `
      <h3><span class="badge badge-official">OFFICIAL</span> Nearby warm spaces</h3>
      <p>The warm-space extract is unavailable. This optional panel does not affect the simulation.</p>
    `;
  }
}

async function renderLivePanels(place, weather, cacheState, cacheAgeMs) {
  elements.contextPanels.hidden = false;
  renderWeatherPanel(place, weather, cacheState, cacheAgeMs);
  await Promise.all([renderUkhsaPanel(place), renderWarmSpacesPanel(place)]);
}

async function useLivePostcode(event) {
  event.preventDefault();
  const postcode = elements.postcodeInput.value;
  elements.postcodeStatus.textContent = "Looking up the postcode and fetching live weather directly in your browser…";
  try {
    await loadLiveModules();
    const result = await liveWeatherModule.fetchLiveWeatherForPostcode(postcode);
    activeWeather = result.weather;
    activePlace = result.place;
    updateProvenanceDock();
    elements.backToSample.hidden = false;
    elements.postcodeStatus.textContent = result.cacheState === "live-fetch"
      ? `Live weather loaded for ${result.place.postcode}. Running the same plan through it.`
      : `Using cached live weather for ${result.place.postcode} because a fresh fetch was unavailable. Running the same plan through it.`;
    renderLivePanels(result.place, result.weather, result.cacheState, result.cacheAgeMs);
    elements.runButton.click();
  } catch (error) {
    elements.postcodeStatus.textContent = error.message || "Live weather could not be loaded. The bundled street still works.";
    elements.contextPanels.hidden = activeWeather.provenance !== "LIVE";
  }
}

function returnToSample() {
  activeWeather = sampleWeather;
  activePlace = null;
  updateProvenanceDock();
  elements.backToSample.hidden = true;
  elements.replayBackButton.hidden = true;
  elements.replayPanel.hidden = true;
  elements.contextPanels.hidden = true;
  elements.postcodeInput.value = "";
  elements.postcodeStatus.textContent = "Back to the bundled SAMPLE street and weather.";
  elements.runButton.click();
}

function runSimulation(event) {
  event.preventDefault();
  stopPlaying();
  const plan = readPlanFromForm();
  elements.runButton.disabled = true;
  elements.printButton.disabled = true;
  elements.results.hidden = false;
  const runSequence = startRunCounter();

  window.setTimeout(async () => {
    try {
      const simulationStarted = performance.now();
      const [stop, cont] = await pairedPolicyResults(plan);
      window.__simulationMs = performance.now() - simulationStarted;
      latest = {
        stop,
        cont,
        selected: plan.selectedPolicy === "stop" ? stop : cont,
        plan,
        weather: activeWeather,
      };
      await runSequence.done;
      elements.statusMessage.textContent = "Results ready. Numbers are modelled stress-test outcomes, not predictions.";
      renderAllResults();
      elements.results.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    } catch (error) {
      console.error(error);
      elements.statusMessage.textContent = "The plan could not be run. Check the controls; the bundled street is still available offline.";
    } finally {
      runSequence.stop();
      elements.runButton.disabled = false;
    }
  }, 40);
}

function updateDeltaCompact() {
  if (!elements.deltaCard || !elements.results || elements.results.hidden) return;
  const compact = window.innerWidth <= 430 && window.scrollY > elements.results.offsetTop + 280;
  elements.deltaCard.classList.toggle("delta-compact", compact);
}

function setLargeText(enabled) {
  document.documentElement.classList.toggle("large-text", enabled);
  elements.textSizeToggle.setAttribute("aria-pressed", String(enabled));
  try {
    window.localStorage.setItem("dayfive-large-text", enabled ? "1" : "0");
  } catch {
    // Local persistence is optional; the toggle still works for this visit.
  }
}

function initTextSize() {
  let enabled = false;
  try {
    enabled = window.localStorage.getItem("dayfive-large-text") === "1";
  } catch {
    enabled = false;
  }
  setLargeText(enabled);
  elements.textSizeToggle.addEventListener("click", () => {
    setLargeText(!document.documentElement.classList.contains("large-text"));
  });
}

function init() {
  initTextSize();
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      window.setTimeout(() => {
        navigator.serviceWorker.register("./sw.js").catch(() => {
          // The offline core already works from static files; service-worker failure must not block it.
        });
      }, 1200);
    }, { once: true });
  }
  renderStreetFrame(0);
  if (reducedMotion) {
    elements.playPause.textContent = "Play";
    elements.stateText.textContent = "Reduced motion is respected: playback starts paused and the day control is exact.";
  }
  elements.extraCheckIns.addEventListener("click", (event) => {
    if (event.target.closest("[data-remove-extra]")) {
      event.target.closest("[data-extra-check]").remove();
      updatePlanSummary();
    }
  });
  elements.form.addEventListener("input", updatePlanSummary);
  elements.form.addEventListener("change", updatePlanSummary);
  updatePlanSummary();
  window.addEventListener("scroll", updateDeltaCompact, { passive: true });
  window.addEventListener("resize", updateDeltaCompact);
  elements.form.addEventListener("submit", runSimulation);
  elements.playPause.addEventListener("click", () => {
    if (playTimer) stopPlaying();
    else startPlaying();
  });
  elements.dayScrub.addEventListener("input", (event) => {
    stopPlaying();
    renderStreetFrame(event.target.value);
  });
  elements.printButton.addEventListener("click", () => window.print());
  elements.postcodeForm.addEventListener("submit", useLivePostcode);
  elements.backToSample.addEventListener("click", returnToSample);
  elements.replayButton.addEventListener("click", runReplay);
  elements.replayBackButton.addEventListener("click", returnToSample);
  elements.weakestLink.addEventListener("click", (event) => {
    if (event.target.closest("[data-apply-weakest]")) applySuggestionAndRerun();
  });
  const counts = Object.values(PARAMS).reduce((acc, entry) => {
    acc[entry.basis] = (acc[entry.basis] || 0) + 1;
    return acc;
  }, {});
  elements.paramCounts.innerHTML = [
    `<span><strong class="dot-number">${counts.source || 0}</strong><em>sourced entries</em></span>`,
    `<span><strong class="dot-number">${counts.assumption || 0}</strong><em>explicit assumptions</em></span>`,
    `<span><strong class="dot-number">${RUN_COUNT.toLocaleString("en-GB")}</strong><em>paired freezes per policy</em></span>`,
  ].join("");
  updateProvenanceDock();
  elements.moduleStatus.hidden = true;
}

init();
