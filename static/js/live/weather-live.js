import { validateWeather } from "../sim/weather-scenarios.js";
const POSTCODE_PATTERN = /^[A-Z]{1,2}[0-9][0-9A-Z]?\s*[0-9][A-Z]{2}$/;
const CACHE_PREFIX = "dayfive-weather-v2:";
export const WEATHER_CACHE_MS = 60 * 60 * 1000;

export function normalisePostcode(input) {
  const compact = String(input || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (compact.length < 5 || compact.length > 7) return null;
  const outward = compact.slice(0, -3);
  const inward = compact.slice(-3);
  const formatted = `${outward} ${inward}`;
  return POSTCODE_PATTERN.test(formatted) ? formatted : null;
}

export function weatherCacheKey(postcode) {
  return `${CACHE_PREFIX}${normalisePostcode(postcode)}`;
}

export function readWeatherCache(storage, postcode) {
  if (!storage) return null;
  try {
    const raw = storage.getItem(weatherCacheKey(postcode));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.weather || !Number.isFinite(parsed.savedAtMs)) return null;
    validateWeather(parsed.weather);
    return parsed;
  } catch {
    return null;
  }
}

export function writeWeatherCache(storage, postcode, payload, nowMs) {
  if (!storage) return;
  try {
    storage.setItem(weatherCacheKey(postcode), JSON.stringify({ ...payload, savedAtMs: nowMs }));
  } catch {
    // Cache is an enhancement; the live journey must continue without it.
  }
}

export function cacheAge(cacheEntry, nowMs) {
  return cacheEntry ? Math.max(0, nowMs - cacheEntry.savedAtMs) : null;
}

export async function lookupPostcode(postcode, { fetcher = fetch } = {}) {
  const normalised = normalisePostcode(postcode);
  if (!normalised) {
    const error = new Error("That does not look like a UK postcode. Check the letters and numbers, then try again.");
    error.code = "invalid_postcode";
    throw error;
  }
  let response;
  try {
    response = await fetcher(`https://api.postcodes.io/postcodes/${encodeURIComponent(normalised.replace(/\s/g, ""))}`);
  } catch (networkError) {
    const error = new Error("The postcode service is unavailable right now. The bundled street still works.");
    error.code = "postcode_service_unavailable";
    error.cause = networkError;
    throw error;
  }
  if (!response.ok) {
    const error = new Error(response.status === 404 ? "That postcode was not found. Check it, or return to the bundled street." : "The postcode service is unavailable right now. The bundled street still works.");
    error.code = response.status === 404 ? "postcode_not_found" : "postcode_service_unavailable";
    error.status = response.status;
    throw error;
  }
  const body = await response.json();
  if (!body?.result?.latitude || !body?.result?.longitude) {
    const error = new Error("The postcode service did not return usable coordinates. The bundled street still works.");
    error.code = "postcode_missing_coordinates";
    throw error;
  }
  return {
    postcode: body.result.postcode || normalised,
    latitude: body.result.latitude,
    longitude: body.result.longitude,
    district: body.result.admin_district || "Unknown district",
    region: body.result.region || null,
    country: body.result.country || "Unknown",
    lsoa: body.result.lsoa || null,
    msoa: body.result.msoa || null,
    imd: typeof body.result.imd === "number" ? body.result.imd : null,
  };
}

function sum(values) {
  return values.reduce((total, value) => total + (Number.isFinite(value) ? value : 0), 0);
}

export function openMeteoUrl(place) {
  const params = new URLSearchParams({
    latitude: String(place.latitude),
    longitude: String(place.longitude),
    hourly: "temperature_2m,apparent_temperature,precipitation,snowfall,wind_speed_10m",
    daily: "temperature_2m_min,temperature_2m_max",
    forecast_days: "16",
    timezone: "Europe/London",
  });
  return `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
}

export function mapOpenMeteoToWeather(body, place, fetchedAt) {
  if (!body?.hourly?.time || !body?.daily?.time) {
    throw new TypeError("Open-Meteo response is missing hourly or daily series");
  }
  const rawDailyCount = body.daily.time.length;
  let validDailyCount = rawDailyCount;
  for (let index = 0; index < rawDailyCount; index += 1) {
    if (!Number.isFinite(body.daily.temperature_2m_min?.[index]) || !Number.isFinite(body.daily.temperature_2m_max?.[index])) {
      validDailyCount = index;
      break;
    }
  }
  if (validDailyCount < 2) {
    throw new TypeError("Open-Meteo response has fewer than two complete daily entries");
  }
  const dailyCount = validDailyCount;
  const rawHourlyCount = body.hourly.time.length;
  const hoursPerDay = Math.floor(rawHourlyCount / rawDailyCount);
  const hourlyCount = Math.min(rawHourlyCount, dailyCount * hoursPerDay);
  const truncationWarnings = dailyCount < rawDailyCount
    ? [`Open-Meteo returned an incomplete final forecast day; the weather input ends at ${body.daily.time[dailyCount - 1]} rather than inventing the missing hours.`]
    : [];
  const daily = body.daily.time.slice(0, dailyCount).map((date, dayIndex) => {
    const start = dayIndex * hoursPerDay;
    const end = Math.min(hourlyCount, start + hoursPerDay);
    const precipValues = body.hourly.precipitation?.slice(start, end) || [];
    const snowValues = body.hourly.snowfall?.slice(start, end) || [];
    const gustValues = body.hourly.wind_speed_10m?.slice(start, end) || [];
    return {
      date,
      tempMinC: body.daily.temperature_2m_min?.[dayIndex],
      tempMaxC: body.daily.temperature_2m_max?.[dayIndex],
      precipMm: Number(sum(precipValues).toFixed(2)),
      snowCm: Number(sum(snowValues).toFixed(2)),
      gustKmh: Math.max(...gustValues.filter(Number.isFinite), 0),
    };
  });
  const hourly = body.hourly.time.slice(0, hourlyCount).map((t, index) => ({
    t,
    tempC: body.hourly.temperature_2m?.[index],
    apparentTempC: body.hourly.apparent_temperature?.[index],
    precipMm: body.hourly.precipitation?.[index] ?? 0,
    snowCm: body.hourly.snowfall?.[index] ?? 0,
    gustKmh: body.hourly.wind_speed_10m?.[index] ?? 0,
  }));
  return {
    provenance: "LIVE",
    source: "Open-Meteo forecast fetched directly in the browser; postcodes.io used only for coordinates.",
    fetchedAt,
    place: `${place.postcode}, ${place.district}, ${place.country}`,
    hourly,
    daily,
    warnings: truncationWarnings,
  };
}

export async function fetchLiveWeatherForPostcode(postcode, {
  fetcher = fetch,
  storage = globalThis.localStorage,
  nowMs = Date.now(),
} = {}) {
  const normalised = normalisePostcode(postcode);
  if (!normalised) {
    const error = new Error("That does not look like a UK postcode. Check the letters and numbers, then try again.");
    error.code = "invalid_postcode";
    throw error;
  }
  const cached = readWeatherCache(storage, normalised);
  const age = cacheAge(cached, nowMs);
  if (cached && age !== null && age <= WEATHER_CACHE_MS) {
    return { ...cached, cacheState: "fresh-cache", cacheAgeMs: age };
  }

  let place;
  try {
    place = await lookupPostcode(normalised, { fetcher });
  } catch (lookupError) {
    if (cached) return { ...cached, cacheState: "stale-after-postcode-error", cacheAgeMs: age };
    throw lookupError;
  }
  let forecastResponse;
  try {
    forecastResponse = await fetcher(openMeteoUrl(place));
  } catch (networkError) {
    if (cached) return { ...cached, cacheState: "stale-after-network-error", cacheAgeMs: age };
    const error = new Error("The live weather service could not be reached. The bundled street still works offline.");
    error.code = "weather_network_error";
    error.cause = networkError;
    throw error;
  }
  if (!forecastResponse.ok) {
    if (cached) {
      return {
        ...cached,
        cacheState: forecastResponse.status === 429 ? "stale-after-429" : "stale-after-weather-error",
        cacheAgeMs: age,
      };
    }
    const error = new Error(forecastResponse.status === 429
      ? "The live weather service is rate-limited right now. The bundled street still works."
      : "The live weather service returned an error. The bundled street still works.");
    error.code = forecastResponse.status === 429 ? "weather_rate_limited" : "weather_http_error";
    error.status = forecastResponse.status;
    throw error;
  }

  const fetchedAt = new Date(nowMs).toISOString();
  const body = await forecastResponse.json();
  const weather = mapOpenMeteoToWeather(body, place, fetchedAt);
  const payload = { place, weather };
  writeWeatherCache(storage, normalised, payload, nowMs);
  return { ...payload, cacheState: "live-fetch", cacheAgeMs: 0 };
}

export function imdContext(place) {
  if (place.country !== "England") {
    return {
      status: "out_of_scope",
      message: "Deprivation context is shown for England only because raw UK nations' IMD ranks are not directly comparable.",
    };
  }
  if (place.imd === null) {
    return {
      status: "unavailable",
      message: "postcodes.io did not return an English IMD rank for this postcode.",
    };
  }
  return {
    status: "ok",
    message: `English IMD rank ${place.imd.toLocaleString("en-GB")} — context only, never compared across UK nations.`,
    rank: place.imd,
  };
}
