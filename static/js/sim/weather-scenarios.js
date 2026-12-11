const SAMPLE_DAILY = [
  ["2026-12-14", 4, 8, 0, 0, 12],
  ["2026-12-15", 0, 5, 0.2, 0, 18],
  ["2026-12-16", -5, -1, 0.4, 1.8, 28],
  ["2026-12-17", -3, 1, 0.1, 0.6, 22],
  ["2026-12-18", 1, 6, 1.2, 0, 17],
  ["2026-12-19", 4, 9, 0.4, 0, 13],
  ["2026-12-20", 3, 8, 0, 0, 11],
  ["2026-12-21", 2, 7, 0, 0, 10],
  ["2026-12-22", 3, 8, 0.2, 0, 12],
  ["2026-12-23", 4, 9, 0, 0, 10],
  ["2026-12-24", 3, 8, 0, 0, 9],
  ["2026-12-25", 4, 8, 0, 0, 9],
];

function pad2(value) {
  return String(value).padStart(2, "0");
}

function hourlyFromDaily(daily) {
  const hourly = [];
  for (const day of daily) {
    for (let hour = 0; hour < 24; hour += 1) {
      const phase = (hour - 14) / 24 * Math.PI * 2;
      const midpoint = (day.tempMinC + day.tempMaxC) / 2;
      const amplitude = (day.tempMaxC - day.tempMinC) / 2;
      const tempC = midpoint - Math.cos(phase) * amplitude;
      hourly.push({
        t: `${day.date}T${pad2(hour)}:00:00Z`,
        tempC: Number(tempC.toFixed(2)),
        apparentTempC: Number((tempC - day.gustKmh / 18).toFixed(2)),
        precipMm: day.precipMm / 24,
        snowCm: day.snowCm / 24,
        gustKmh: day.gustKmh,
      });
    }
  }
  return hourly;
}

function makeScenario({ provenance, source, place, rows, fetchedAt = null }) {
  const daily = rows.map(([date, tempMinC, tempMaxC, precipMm, snowCm, gustKmh]) => ({
    date,
    tempMinC,
    tempMaxC,
    precipMm,
    snowCm,
    gustKmh,
  }));
  return {
    provenance,
    source,
    fetchedAt,
    place,
    hourly: hourlyFromDaily(daily),
    daily,
  };
}

export function bundledSampleWeather() {
  return makeScenario({
    provenance: "SAMPLE",
    source: "Bundled fictional cold-snap scenario created for planning stress tests; not a forecast.",
    place: "Fictional sample street, UK",
    rows: SAMPLE_DAILY,
  });
}

export function mildWeather() {
  return makeScenario({
    provenance: "SAMPLE",
    source: "Bundled mild control scenario created only for tests.",
    place: "Fictional sample street, UK",
    rows: SAMPLE_DAILY.map(([date], index) => [date, 5 + (index % 2), 10, 0, 0, 8]),
  });
}

function finiteOrNull(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function validateWeather(input) {
  const warnings = Array.isArray(input?.warnings) ? [...input.warnings] : [];
  if (!input || typeof input !== "object") {
    throw new TypeError("weather must be an object following the Day Five weather contract");
  }
  if (!Array.isArray(input.daily) || input.daily.length < 2) {
    throw new TypeError("weather.daily must contain at least two daily entries");
  }
  if (!Array.isArray(input.hourly) || input.hourly.length === 0) {
    throw new TypeError("weather.hourly must contain hourly entries; missing hourly weather is not silently invented");
  }

  const daily = input.daily.map((day, index) => {
    if (!day || typeof day.date !== "string") {
      throw new TypeError(`weather.daily[${index}] requires a date string`);
    }
    const normalized = { ...day };
    for (const field of ["tempMinC", "tempMaxC"]) {
      if (finiteOrNull(normalized[field]) === null) {
        throw new TypeError(`weather.daily[${index}].${field} is required and cannot be filled honestly`);
      }
    }
    for (const field of ["precipMm", "snowCm", "gustKmh"]) {
      if (finiteOrNull(normalized[field]) === null) {
        normalized[field] = 0;
        warnings.push(`Missing daily ${field} on ${day.date}; filled with 0 and labelled in warnings.`);
      }
    }
    return normalized;
  });

  const hourly = input.hourly.map((entry, index) => {
    if (!entry || typeof entry.t !== "string") {
      throw new TypeError(`weather.hourly[${index}] requires a timestamp string`);
    }
    const dayIndex = Math.min(Math.floor(index / 24), daily.length - 1);
    const day = daily[dayIndex];
    const normalized = { ...entry };
    if (finiteOrNull(normalized.tempC) === null) {
      normalized.tempC = (day.tempMinC + day.tempMaxC) / 2;
      warnings.push(`Missing hourly tempC at ${entry.t}; filled with that day's mean and labelled in warnings.`);
    }
    if (finiteOrNull(normalized.apparentTempC) === null) {
      normalized.apparentTempC = normalized.tempC;
      warnings.push(`Missing hourly apparentTempC at ${entry.t}; filled with tempC and labelled in warnings.`);
    }
    for (const field of ["precipMm", "snowCm", "gustKmh"]) {
      if (finiteOrNull(normalized[field]) === null) {
        normalized[field] = 0;
        warnings.push(`Missing hourly ${field} at ${entry.t}; filled with 0 and labelled in warnings.`);
      }
    }
    return normalized;
  });

  return {
    ...input,
    provenance: input.provenance || "SAMPLE",
    source: input.source || "unspecified weather source",
    fetchedAt: input.fetchedAt ?? null,
    place: input.place || "unspecified place",
    daily,
    hourly,
    warnings,
  };
}

export function weatherDayMarkers(weather, thawMinTempC) {
  const daily = weather.daily;
  let coldestDay = 0;
  for (let index = 1; index < daily.length; index += 1) {
    if (daily[index].tempMinC < daily[coldestDay].tempMinC) coldestDay = index;
  }
  let thawDay = daily.length - 1;
  let thawObserved = false;
  for (let index = coldestDay + 1; index < daily.length; index += 1) {
    if (daily[index].tempMinC >= thawMinTempC) {
      thawDay = index;
      thawObserved = true;
      break;
    }
  }
  return { coldestDay, thawDay, thawObserved };
}
