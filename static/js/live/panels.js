export function parseUkhsaColdAlerts(html) {
  const source = String(html || "");
  const arrayPattern = /"data":(\[\{"status"(?:.|\n)*?\}\])/g;
  const candidates = [];
  for (const match of source.matchAll(arrayPattern)) {
    try {
      const rows = JSON.parse(match[1]);
      if (!Array.isArray(rows) || rows.length === 0) continue;
      const entries = rows.filter((row) =>
        typeof row?.status === "string" &&
        typeof row?.geography_name === "string" &&
        typeof row?.geography_code === "string" &&
        typeof row?.refresh_date === "string" &&
        Number.isFinite(Date.parse(row.refresh_date))
      );
      if (entries.length === rows.length && entries.length > 0) {
        candidates.push({
          entries,
          maxRefreshMs: Math.max(...entries.map((entry) => Date.parse(entry.refresh_date))),
        });
      }
    } catch {
      // Ignore unrelated embedded JSON fragments.
    }
  }
  if (candidates.length === 0) {
    return { status: "empty", items: [], message: "No cold-health alert data could be read from the UKHSA page." };
  }
  candidates.sort((a, b) => b.maxRefreshMs - a.maxRefreshMs);
  const latestBlock = candidates[0].entries;
  const refreshDate = latestBlock.reduce((latest, entry) =>
    Date.parse(entry.refresh_date) > Date.parse(latest) ? entry.refresh_date : latest,
    latestBlock[0].refresh_date
  );
  if (latestBlock.length !== 9) {
    return {
      status: "unavailable",
      items: [],
      refreshDate,
      message: `UKHSA page shape changed: expected nine regions in the newest block, found ${latestBlock.length}.`,
    };
  }
  return {
    status: "ok",
    provenance: "OFFICIAL",
    source: "UKHSA weather-health alerts dashboard cold page",
    sourceUrl: "https://ukhsa-dashboard.data.gov.uk/weather-health-alerts/cold",
    refreshDate,
    items: latestBlock.map((entry) => ({
      region: entry.geography_name,
      code: entry.geography_code,
      status: entry.status,
    })),
  };
}

export function haversineKm(lat1, lon1, lat2, lon2) {
  const radiusKm = 6371;
  const toRadians = (degrees) => degrees * Math.PI / 180;
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) ** 2;
  return radiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function nearestWarmSpaces(places, latitude, longitude, limit = 5) {
  if (!Array.isArray(places)) return [];
  return places
    .map((place) => ({
      ...place,
      distanceKm: haversineKm(latitude, longitude, place.lat, place.lon),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm || a.title.localeCompare(b.title))
    .slice(0, limit);
}

export async function fetchUkhsaPanel({ apiBase = globalThis.DAYFIVE_API_BASE || "", fetcher = fetch } = {}) {
  const base = apiBase.replace(/\/$/, "");
  try {
    const response = await fetcher(`${base}/api/ukhsa`);
    if (!response.ok) {
      return {
        status: "unavailable",
        provenance: "OFFICIAL",
        message: "The optional UKHSA cache is unavailable. Use the official UKHSA link instead.",
        officialUrl: "https://ukhsa-dashboard.data.gov.uk/weather-health-alerts/cold",
      };
    }
    return await response.json();
  } catch {
    return {
      status: "unavailable",
      provenance: "OFFICIAL",
      message: "The optional UKHSA cache could not be reached. Use the official UKHSA link instead.",
      officialUrl: "https://ukhsa-dashboard.data.gov.uk/weather-health-alerts/cold",
    };
  }
}

export function ukhsaPanelState(place, ukhsaResponse) {
  if (place.country !== "England") {
    return {
      status: "out_of_coverage",
      title: "UKHSA cold-health alerts cover England only",
      message: `${place.country} is outside this panel's coverage. Check your national weather-health service; this is not the same as “no alert”.`,
      officialUrl: "https://ukhsa-dashboard.data.gov.uk/weather-health-alerts/cold",
    };
  }
  if (!ukhsaResponse || ukhsaResponse.status !== "ok") {
    return {
      status: "unavailable",
      title: "UKHSA alert unavailable",
      message: ukhsaResponse?.message || "The optional UKHSA panel is unavailable. The simulation does not depend on it.",
      officialUrl: "https://ukhsa-dashboard.data.gov.uk/weather-health-alerts/cold",
    };
  }
  const region = ukhsaResponse.items.find((item) => item.region === place.region);
  if (!region) {
    return {
      status: "unavailable",
      title: "UKHSA region not matched",
      message: `The postcode region “${place.region || "unknown"}” could not be matched to the nine England alert regions.`,
      officialUrl: ukhsaResponse.sourceUrl,
    };
  }
  return {
    status: "ok",
    title: `${region.status} cold-health alert for ${region.region}`,
    message: `Official UKHSA regional alert context. This is not a household forecast or personal health advice.`,
    region,
    checkedAt: ukhsaResponse.checkedAt,
    refreshDate: ukhsaResponse.refreshDate,
    officialUrl: ukhsaResponse.sourceUrl,
  };
}

export async function loadBundledWarmSpaces({ importer = () => import("../data/warm-spaces.js") } = {}) {
  const module = await importer();
  return module.WARM_SPACES;
}
