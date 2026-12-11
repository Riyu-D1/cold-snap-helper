import { parseUkhsaColdAlerts } from "../static/js/live/panels.js";

const UKHSA_URL = "https://ukhsa-dashboard.data.gov.uk/weather-health-alerts/cold";
const CACHE_MS = 30 * 60 * 1000;
const UPSTREAM_TIMEOUT_MS = 5000;
let cache = null;

export async function getUkhsaPayload({ fetcher = fetch, nowMs = Date.now() } = {}) {
  if (cache && nowMs < cache.expiresAtMs) return { ...cache.payload, cacheState: "cache" };
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    const response = await fetcher(UKHSA_URL, { signal: controller.signal });
    if (!response.ok) throw new Error(`upstream ${response.status}`);
    const html = await response.text();
    const parsed = parseUkhsaColdAlerts(html);
    const payload = {
      status: parsed.status === "ok" ? "ok" : "empty",
      provenance: "OFFICIAL",
      checkedAt: new Date(nowMs).toISOString(),
      refreshDate: parsed.refreshDate || null,
      items: parsed.items || [],
      sourceUrl: UKHSA_URL,
      message: parsed.status === "ok" ? "UKHSA cold-health alerts parsed from the official dashboard page." : parsed.message,
    };
    cache = { payload, expiresAtMs: nowMs + CACHE_MS };
    return { ...payload, cacheState: "upstream" };
  } catch {
    if (cache) {
      return {
        ...cache.payload,
        status: cache.payload.status === "ok" ? "ok" : "unavailable",
        cacheState: "stale-cache",
        message: "Showing the last known UKHSA data because the official page could not be reached.",
      };
    }
    return {
      status: "unavailable",
      provenance: "OFFICIAL",
      checkedAt: new Date(nowMs).toISOString(),
      items: [],
      sourceUrl: UKHSA_URL,
      message: "UKHSA alert data is unavailable. Check the official page directly.",
    };
  } finally {
    clearTimeout(timeout);
  }
}

export default async function handler(request, response) {
  const payload = await getUkhsaPayload();
  response.setHeader("cache-control", "public, max-age=900, stale-while-revalidate=1800");
  response.setHeader("content-type", "application/json; charset=utf-8");
  response.status(200).json(payload);
}
