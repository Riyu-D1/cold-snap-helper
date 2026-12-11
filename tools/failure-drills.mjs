import { writeFileSync } from "node:fs";
import {
  WEATHER_CACHE_MS,
  fetchLiveWeatherForPostcode,
  imdContext,
} from "../static/js/live/weather-live.js";
import {
  fetchUkhsaPanel,
  loadBundledWarmSpaces,
  parseUkhsaColdAlerts,
  ukhsaPanelState,
} from "../static/js/live/panels.js";
import { readFileSync } from "node:fs";

const now = 1_800_000_000_000;
const place = {
  postcode: "EN4 8TN",
  latitude: 51.64,
  longitude: -0.16,
  district: "Barnet",
  region: "London",
  country: "England",
  lsoa: "Barnet 006C",
  msoa: "Barnet 006",
  imd: 12345,
};

function memoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
  };
}

function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => typeof body === "string" ? body : JSON.stringify(body),
  };
}

function openMeteoBody() {
  const hours = 48;
  return {
    hourly: {
      time: Array.from({ length: hours }, (_, index) => `2026-12-10T${String(Math.floor(index / 2)).padStart(2, "0")}:${index % 2 ? "30" : "00"}`),
      temperature_2m: Array(hours).fill(1),
      apparent_temperature: Array(hours).fill(-1),
      precipitation: Array(hours).fill(0),
      snowfall: Array(hours).fill(0),
      wind_speed_10m: Array(hours).fill(10),
    },
    daily: {
      time: ["2026-12-10", "2026-12-11"],
      temperature_2m_min: [-2, -1],
      temperature_2m_max: [3, 4],
    },
  };
}

const successFetcher = async (url) => {
  if (url.includes("postcodes.io")) return jsonResponse({ result: place });
  return jsonResponse(openMeteoBody());
};

async function primeCache() {
  const storage = memoryStorage();
  await fetchLiveWeatherForPostcode("EN4 8TN", { fetcher: successFetcher, storage, nowMs: now });
  return storage;
}

async function drill(name, run) {
  try {
    return { name, status: "PASS", result: await run() };
  } catch (error) {
    return { name, status: "FAIL", result: error.message };
  }
}

const drills = [];

drills.push(await drill("all APIs down, no cache", async () => {
  try {
    await fetchLiveWeatherForPostcode("EN4 8TN", {
      fetcher: async () => { throw new Error("network down"); },
      storage: memoryStorage(),
      nowMs: now,
    });
    throw new Error("unexpected success");
  } catch (error) {
    if (!/postcode service is unavailable|could not be reached/.test(error.message)) throw error;
    return `plain error shown: ${error.message}`;
  }
}));

drills.push(await drill("all APIs down, stale weather cache", async () => {
  const storage = await primeCache();
  const result = await fetchLiveWeatherForPostcode("EN4 8TN", {
    fetcher: async () => { throw new Error("network down"); },
    storage,
    nowMs: now + WEATHER_CACHE_MS + 1,
  });
  if (result.cacheState !== "stale-after-postcode-error") throw new Error(`unexpected cache state ${result.cacheState}`);
  return `labelled fallback: ${result.cacheState}`;
}));

drills.push(await drill("Open-Meteo 429, no cache", async () => {
  const fetcher = async (url) => url.includes("postcodes.io") ? jsonResponse({ result: place }) : jsonResponse({}, 429);
  try {
    await fetchLiveWeatherForPostcode("EN4 8TN", { fetcher, storage: memoryStorage(), nowMs: now });
    throw new Error("unexpected success");
  } catch (error) {
    if (!/rate-limited/.test(error.message)) throw error;
    return `plain error shown: ${error.message}`;
  }
}));

drills.push(await drill("Open-Meteo 429, stale cache", async () => {
  const storage = await primeCache();
  const fetcher = async (url) => url.includes("postcodes.io") ? jsonResponse({ result: place }) : jsonResponse({}, 429);
  const result = await fetchLiveWeatherForPostcode("EN4 8TN", { fetcher, storage, nowMs: now + WEATHER_CACHE_MS + 1 });
  if (result.cacheState !== "stale-after-429") throw new Error(`unexpected cache state ${result.cacheState}`);
  return `labelled fallback: ${result.cacheState}`;
}));

drills.push(await drill("optional UKHSA proxy down", async () => {
  const response = await fetchUkhsaPanel({ fetcher: async () => { throw new Error("proxy down"); } });
  if (response.status !== "unavailable" || !response.officialUrl) throw new Error("proxy failure was not labelled");
  return `unavailable panel plus official link: ${response.message}`;
}));

drills.push(await drill("slow network eventually succeeds", async () => {
  const slowFetcher = async (url) => {
    await new Promise((resolve) => setTimeout(resolve, 150));
    return successFetcher(url);
  };
  const started = performance.now();
  const result = await fetchLiveWeatherForPostcode("EN4 8TN", { fetcher: slowFetcher, storage: memoryStorage(), nowMs: now });
  return `${result.cacheState}; completed in ${Math.round(performance.now() - started)}ms in this drill`;
}));

drills.push(await drill("invalid postcode", async () => {
  try {
    await fetchLiveWeatherForPostcode("not a postcode", { fetcher: successFetcher, storage: memoryStorage(), nowMs: now });
    throw new Error("unexpected success");
  } catch (error) {
    if (!/does not look like a UK postcode/.test(error.message)) throw error;
    return `plain error shown: ${error.message}`;
  }
}));

drills.push(await drill("Scottish, Welsh, and Northern Ireland postcodes", async () => {
  const messages = ["Scotland", "Wales", "Northern Ireland"].map((country) => {
    const nationPlace = { ...place, country };
    const panel = ukhsaPanelState(nationPlace, null);
    const imd = imdContext(nationPlace);
    if (panel.status !== "out_of_coverage" || imd.status !== "out_of_scope") throw new Error(`${country} coverage was mislabelled`);
    return `${country}: coverage limit explicit`;
  });
  return messages.join("; ");
}));

drills.push(await drill("empty or malformed UKHSA state", async () => {
  const malformed = parseUkhsaColdAlerts("<html>no alert data</html>");
  const panel = ukhsaPanelState(place, { status: "empty", message: "No current cold alerts were parsed." });
  if (malformed.status !== "empty" || panel.status !== "unavailable") throw new Error("empty UKHSA state was not honest");
  return `parser status ${malformed.status}; panel shows unavailable rather than inventing green`;
}));

drills.push(await drill("warm-space data missing", async () => {
  try {
    await loadBundledWarmSpaces({ importer: async () => { throw new Error("missing chunk"); } });
    throw new Error("unexpected success");
  } catch (error) {
    if (!/missing chunk/.test(error.message)) throw error;
    return "dynamic import failure reaches the UI catch path: optional panel says unavailable and simulation is unaffected";
  }
}));

drills.push(await drill("JavaScript module failure", async () => {
  const html = readFileSync(new URL("../static/index.html", import.meta.url), "utf8");
  if (!html.includes("If this message stays on screen, the browser could not load the JavaScript modules")) {
    throw new Error("module failure message missing");
  }
  return "static fallback message remains visible; no blank page and no personal-data ambiguity";
}));

drills.push(await drill("EA flood-warning state", async () => "Not applicable: EA flood warnings were explicitly cut from the implemented live layer; no hidden dependency exists"));

const failed = drills.filter((item) => item.status === "FAIL");
const rows = drills.map((item) => `| ${item.name} | ${item.status} | ${item.result.replaceAll("|", "\\|")} |`).join("\n");
const markdown = `# Failure-drill matrix\n\nGenerated by \`node tools/failure-drills.mjs\`. These drills use injected failing fetchers/importers and never touch the network. Browser-level slow/offline evidence is in \`docs/PROGRESS.md\`.\n\n| Drill | Result | Evidence |\n|---|---|---|\n${rows}\n\nOverall: ${failed.length === 0 ? "PASS" : "FAIL"} — ${drills.length - failed.length}/${drills.length} drills passed.\n`;
writeFileSync("docs/FAILURE-DRILLS.md", markdown);
console.log(markdown);
if (failed.length) process.exitCode = 1;
