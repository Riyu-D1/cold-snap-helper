import { runMonteCarlo, defaultPlan, HOUSEHOLD_STATES } from "../sim/engine.js";
import { generateStreet } from "../sim/street.js";
import { bundledSampleWeather } from "../sim/weather-scenarios.js";
import { createStreetRenderer } from "../render/street-canvas.js";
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
  stateSummary,
} from "./journey-logic.js";

const DEMO_SEED = "dayfive-demo";
const RUN_COUNT = 1000;

const elements = {
  canvas: document.querySelector("#streetCanvas"),
  moduleStatus: document.querySelector("#moduleStatus"),
  form: document.querySelector("#planForm"),
  runButton: document.querySelector("#runButton"),
  printButton: document.querySelector("#printButton"),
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
  printRows: document.querySelector("#printRows"),
  printProvenance: document.querySelector("#printProvenance"),
};

const street = generateStreet({ seed: `${DEMO_SEED}:street` });
const sampleWeather = bundledSampleWeather();
const renderer = createStreetRenderer(elements.canvas, { street });
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let latest = null;
let currentFrameDay = 0;
let playTimer = null;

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
  let dateLabel = "before the freeze";
  if (latest) {
    const frame = frameForDay(latest.selected.representative, currentFrameDay);
    states = frame.states;
    const weatherDay = latest.weather.daily[Math.min(currentFrameDay, latest.weather.daily.length - 1)];
    dateLabel = weatherDay ? formatIsoDate(weatherDay.date) : `day ${currentFrameDay}`;
  }
  elements.dayOutput.value = `Day ${currentFrameDay} · ${dateLabel}`;
  renderer.render({
    states,
    day: currentFrameDay,
    label: `Day ${currentFrameDay} · ${dateLabel}`,
  });
  elements.stateText.textContent = `Day ${currentFrameDay}: ${stateSummary(states)}.`;
}

function stopPlaying() {
  if (playTimer) window.clearInterval(playTimer);
  playTimer = null;
  elements.playPause.textContent = "Play";
}

function startPlaying() {
  if (!latest) return;
  stopPlaying();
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
  const delay = Number(document.querySelector("#escalationDelay").value);
  const order = document.querySelector("#escalationOrder").value === "knock-call"
    ? ["knock", "call"]
    : ["call", "knock"];
  const selectedPolicy = document.querySelector('input[name="checkingPolicy"]:checked')?.value || "continue";
  return {
    ...base,
    checkIns: [
      {
        hour: Number(document.querySelector("#morningHour").value),
        channel: document.querySelector("#morningChannel").value,
      },
      {
        hour: Number(document.querySelector("#eveningHour").value),
        channel: document.querySelector("#eveningChannel").value,
      },
    ],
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
    weather: sampleWeather,
    plan,
    policy: { stopAtThaw },
    runs: RUN_COUNT,
    seed: DEMO_SEED,
  });
}

function resultCell(value) {
  return `<strong>${escapeHtml(value)}</strong><span class="badge badge-modelled">MODELLED</span>`;
}

function renderComparison(stop, cont) {
  const rows = reliabilityRows(stop, cont).map(({ key, label, result }) => `
    <tr data-policy="${key}">
      <th scope="row">${escapeHtml(label)}</th>
      <td>${resultCell(formatPercent(result.foundWithin4h))}<br><span class="small-text">of need episodes</span></td>
      <td>${resultCell(formatPercent(result.foundWithin12h))}<br><span class="small-text">of need episodes</span></td>
      <td>${resultCell(formatPercent(result.foundWithin24h))}<br><span class="small-text">of need episodes</span></td>
      <td>${resultCell(formatPercent(result.highlighted.stillUnvisitedDayFive))}<br><span class="small-text">${result.highlighted.stillUnvisitedDayFiveCount} of ${result.highlighted.needEpisodes} cold snaps where Mrs A needs a visit</span></td>
    </tr>
  `).join("");
  elements.abRows.innerHTML = rows;

  const delta = deriveAbDelta(stop, cont);
  elements.deltaCard.innerHTML = `
    <strong>${escapeHtml(formatPercent(delta.absolute))} fewer left unvisited</strong>
    <p>${escapeHtml(delta.plainEnglish)}</p>
    <p><span class="badge badge-modelled">MODELLED</span> Paired seeds: same weather, households, and failure streams. Only the checking policy changes.</p>
  `;
}

function markerLabels(day) {
  const markers = [];
  if (day.isColdest) markers.push(["coldest", "coldest day"]);
  if (day.isThaw) markers.push(["thaw", "ice starts melting"]);
  if (day.isDayFive) markers.push(["dayfive", "Day Five"]);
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

function renderCalendar(result, plan) {
  const rows = calendarPlanRows(result);
  elements.printRows.innerHTML = rows.map((row) => `
    <tr>
      <td>Day ${row.day}<br>${escapeHtml(row.date)}</td>
      <td>${escapeHtml(row.marker || "cold snap watch")}</td>
      <td>${escapeHtml(row.action)}</td>
    </tr>
  `).join("");
  elements.printProvenance.textContent = `Provenance: SAMPLE bundled fictional street and weather; MODELLED plan stress test. Plan uses ${capacityCaption(result)}. Generated in the browser; no personal data is stored. In an emergency call 999; for non-emergency medical advice call 111; for power cuts call 105.`;
}

function renderAllResults() {
  const { stop, cont, selected, plan } = latest;
  elements.results.hidden = false;
  elements.runMeta.textContent = `${RUN_COUNT.toLocaleString("en-GB")} paired runs per policy · seed ${DEMO_SEED} · ${street.householdCount} SAMPLE households · ${capacityCaption(selected)}.`;
  renderComparison(stop, cont);
  renderTimeline(selected);
  renderFailures(selected);
  renderCalendar(selected, plan);
  elements.dayScrub.max = String(sampleWeather.daily.length - 1);
  elements.dayScrub.disabled = false;
  elements.playPause.disabled = false;
  elements.printButton.disabled = false;
  renderStreetFrame(0);
}

function runSimulation(event) {
  event.preventDefault();
  stopPlaying();
  const plan = readPlanFromForm();
  elements.runButton.disabled = true;
  elements.printButton.disabled = true;
  elements.results.hidden = false;
  elements.statusMessage.textContent = "Freezing the street 1,000 times under each policy…";

  window.setTimeout(() => {
    try {
      const stop = policyResult(plan, true);
      const cont = policyResult(plan, false);
      latest = {
        stop,
        cont,
        selected: plan.selectedPolicy === "stop" ? stop : cont,
        plan,
        weather: sampleWeather,
      };
      elements.statusMessage.textContent = "Results ready. Numbers are modelled stress-test outcomes, not predictions.";
      renderAllResults();
      elements.results.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    } catch (error) {
      console.error(error);
      elements.statusMessage.textContent = "The plan could not be run. Check the controls; the bundled street is still available offline.";
    } finally {
      elements.runButton.disabled = false;
    }
  }, 40);
}

function init() {
  renderStreetFrame(0);
  if (reducedMotion) {
    elements.playPause.textContent = "Play";
    elements.stateText.textContent = "Reduced motion is respected: playback starts paused and the day control is exact.";
  }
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
  elements.moduleStatus.hidden = true;
}

init();
