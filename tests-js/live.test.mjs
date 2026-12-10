import test from "node:test";
import assert from "node:assert/strict";
import { validateWeather } from "../static/js/sim/weather-scenarios.js";
import {
  WEATHER_CACHE_MS,
  fetchLiveWeatherForPostcode,
  imdContext,
  mapOpenMeteoToWeather,
  normalisePostcode,
  openMeteoUrl,
  weatherCacheKey,
} from "../static/js/live/weather-live.js";
import {
  haversineKm,
  nearestWarmSpaces,
  parseUkhsaColdAlerts,
  ukhsaPanelState,
} from "../static/js/live/panels.js";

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

const placeResult = {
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

function openMeteoBody() {
  const hours = 48;
  return {
    hourly: {
      time: Array.from({ length: hours }, (_, index) => `2026-12-10T${String(Math.floor(index / 2)).padStart(2, "0")}:${index % 2 ? "30" : "00"}`),
      temperature_2m: Array(hours).fill(1),
      apparent_temperature: Array(hours).fill(-1),
      precipitation: Array(hours).fill(0.1),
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

test("postcode normalisation accepts UK postcodes and rejects malformed input", () => {
  assert.equal(normalisePostcode("en48tn"), "EN4 8TN");
  assert.equal(normalisePostcode(" IV2 3BW "), "IV2 3BW");
  assert.equal(normalisePostcode("90210"), null);
  assert.equal(normalisePostcode("not a postcode"), null);
});

test("Open-Meteo mapping produces the engine weather contract with LIVE provenance", () => {
  const weather = mapOpenMeteoToWeather(openMeteoBody(), placeResult, "2026-12-10T00:00:00.000Z");
  const validated = validateWeather(weather);
  assert.equal(validated.provenance, "LIVE");
  assert.equal(validated.daily.length, 2);
  assert.equal(validated.daily[0].tempMinC, -2);
  assert.equal(validated.daily[0].precipMm, 2.4);
  assert.equal(validated.hourly.length, 48);
  assert.deepEqual(validated.warnings, []);
  assert.ok(openMeteoUrl(placeResult).includes("forecast_days=16"));
  assert.ok(openMeteoUrl(placeResult).includes("timezone=Europe%2FLondon"));
});

test("cache and 429 behaviour: fresh cache wins; stale cache is labelled after rate limit", async () => {
  const storage = memoryStorage();
  const now = 1_800_000_000_000;
  let calls = 0;
  const successfulFetcher = async (url) => {
    calls += 1;
    if (url.includes("postcodes.io")) return jsonResponse({ result: placeResult });
    return jsonResponse(openMeteoBody());
  };
  const first = await fetchLiveWeatherForPostcode("EN4 8TN", { fetcher: successfulFetcher, storage, nowMs: now });
  assert.equal(first.cacheState, "live-fetch");
  const cached = await fetchLiveWeatherForPostcode("EN4 8TN", { fetcher: async () => { throw new Error("must not fetch"); }, storage, nowMs: now + 1000 });
  assert.equal(cached.cacheState, "fresh-cache");

  const rateLimitedFetcher = async (url) => {
    if (url.includes("postcodes.io")) return jsonResponse({ result: placeResult });
    return jsonResponse({}, 429);
  };
  const stale = await fetchLiveWeatherForPostcode("EN4 8TN", {
    fetcher: rateLimitedFetcher,
    storage,
    nowMs: now + WEATHER_CACHE_MS + 1,
  });
  assert.equal(stale.cacheState, "stale-after-429");
  assert.equal(stale.weather.provenance, "LIVE");
  assert.ok(calls > 0);

  const postcodeDown = await fetchLiveWeatherForPostcode("EN4 8TN", {
    fetcher: async () => jsonResponse({}, 503),
    storage,
    nowMs: now + WEATHER_CACHE_MS + 2,
  });
  assert.equal(postcodeDown.cacheState, "stale-after-postcode-error");
});


test("corrupt cached weather is rejected instead of crashing the planner", async () => {
  const storage = memoryStorage();
  const now = 1_800_000_000_000;
  storage.setItem(weatherCacheKey("EN4 8TN"), JSON.stringify({
    savedAtMs: now,
    weather: {
      provenance: "LIVE",
      daily: [{ date: "2026-12-10", tempMinC: null, tempMaxC: 2 }],
      hourly: [{ t: "2026-12-10T00:00", tempC: 0 }],
    },
  }));
  const fetcher = async (url) => {
    if (url.includes("postcodes.io")) return jsonResponse({ result: placeResult });
    return jsonResponse(openMeteoBody());
  };
  const result = await fetchLiveWeatherForPostcode("EN4 8TN", { fetcher, storage, nowMs: now + 1 });
  assert.equal(result.cacheState, "live-fetch");
  assert.equal(result.weather.provenance, "LIVE");
});

test("invalid postcode and uncached rate limit produce plain errors, never silent data", async () => {
  await assert.rejects(() => fetchLiveWeatherForPostcode("bad", { fetcher: async () => { throw new Error("network"); }, storage: memoryStorage() }), /does not look like a UK postcode/);
  const fetcher = async (url) => {
    if (url.includes("postcodes.io")) return jsonResponse({ result: placeResult });
    return jsonResponse({}, 429);
  };
  await assert.rejects(() => fetchLiveWeatherForPostcode("EN4 8TN", { fetcher, storage: memoryStorage(), nowMs: 1 }), /rate-limited/);
});

test("IMD context is England-only and never compares raw UK nations", () => {
  assert.equal(imdContext(placeResult).status, "ok");
  const scotland = { ...placeResult, country: "Scotland", imd: 5000 };
  const state = imdContext(scotland);
  assert.equal(state.status, "out_of_scope");
  assert.match(state.message, /England only/);
});

function alertEntry(status, region, code, refreshDate) {
  return `{"status":"${status}","geography_name":"${region}","geography_code":"${code}","refresh_date":"${refreshDate}"}`;
}

function ukhsaFixture() {
  const regions = [
    ["North East", "E12000001"], ["North West", "E12000002"], ["Yorkshire and The Humber", "E12000003"],
    ["East Midlands", "E12000004"], ["West Midlands", "E12000005"], ["East of England", "E12000006"],
    ["London", "E12000007"], ["South East", "E12000008"], ["South West", "E12000009"],
  ];
  const stale = regions.map(([name, code]) => alertEntry("Green", name, code, "2026-08-18T09:00:00+01:00")).join(",");
  const current = regions.map(([name, code], index) => alertEntry(index < 2 ? "Yellow" : "Green", name, code, "2026-12-09T11:59:11Z")).join(",");
  return `<html><script>window["__RQ_R_x"].push({"queries":[{"state":{"data":{"success":true,"data":[${stale}]},"queryKey":["weather-alert-list","heat"]},{"state":{"data":{"success":true,"data":[${current}]},"queryKey":["weather-alert-list","cold"]}]})</script></html>`;
}

test("UKHSA parser selects newest nine-region block over stale Green block", () => {
  const parsed = parseUkhsaColdAlerts(ukhsaFixture());
  assert.equal(parsed.status, "ok");
  assert.equal(parsed.items.length, 9);
  assert.equal(parsed.refreshDate, "2026-12-09T11:59:11Z");
  assert.equal(parsed.items.find((item) => item.region === "North East").status, "Yellow");
  assert.equal(parsed.items.find((item) => item.region === "London").status, "Green");
});

test("UKHSA parser fails unavailable when newest block does not have nine regions", () => {
  const html = `{"data":[${alertEntry("Yellow", "London", "E12000007", "2026-12-09T11:59:11Z")}]}`;
  const parsed = parseUkhsaColdAlerts(html);
  assert.equal(parsed.status, "unavailable");
  assert.match(parsed.message, /expected nine regions/);
});

test("haversine nearest five orders warm spaces by distance", () => {
  const places = [
    { title: "far", lat: 55, lon: -2 },
    { title: "near", lat: 51.65, lon: -0.16 },
    { title: "middle", lat: 52, lon: -0.5 },
    { title: "near two", lat: 51.66, lon: -0.15 },
    { title: "middle two", lat: 51.9, lon: -0.3 },
    { title: "far two", lat: 54, lon: -3 },
  ];
  const nearest = nearestWarmSpaces(places, 51.64, -0.16, 5);
  assert.equal(nearest.length, 5);
  assert.equal(nearest[0].title, "near");
  assert.ok(nearest[0].distanceKm < nearest[1].distanceKm);
  assert.ok(haversineKm(51.64, -0.16, 51.64, -0.16) < 0.001);
});

test("panel states distinguish Scotland coverage from unavailable England panel", () => {
  const scotland = { ...placeResult, country: "Scotland" };
  const out = ukhsaPanelState(scotland, null);
  assert.equal(out.status, "out_of_coverage");
  assert.match(out.message, /not the same as “no alert”/);
  const unavailable = ukhsaPanelState(placeResult, { status: "unavailable", message: "proxy down" });
  assert.equal(unavailable.status, "unavailable");
  assert.equal(unavailable.message, "proxy down");
});
