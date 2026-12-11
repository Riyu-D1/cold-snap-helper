import { writeFileSync, statSync } from "node:fs";

const SOURCE = "https://warm.open-innovations.org/data/places.geojson";
const OUT = "static/js/data/warm-spaces.js";

const response = await fetch(SOURCE);
if (!response.ok) throw new Error(`Warm spaces source returned HTTP ${response.status}`);
const rawText = await response.text();
const invalidCoordinateTokens = (rawText.match(/\bNaN\b/g) || []).length;
const data = JSON.parse(rawText.replace(/\bNaN\b/g, "null"));
if (!Array.isArray(data.features)) throw new Error("Warm spaces source is not a GeoJSON FeatureCollection");

const places = [];
for (const feature of data.features) {
  const coordinates = feature.geometry?.coordinates;
  const properties = feature.properties || {};
  if (!Array.isArray(coordinates) || coordinates.length < 2) continue;
  const [lon, lat] = coordinates;
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
  places.push({
    title: String(properties.title || "Warm space").slice(0, 80),
    address: String(properties.address || "").slice(0, 120),
    hours: String(properties.hours?._text || properties.hours?.opening || "Hours not published").slice(0, 100),
    lat: Number(lat.toFixed(4)),
    lon: Number(lon.toFixed(4)),
  });
}

const bundle = {
  provenance: "OFFICIAL",
  source: "Open Innovations / Warm Welcome warm spaces dataset",
  sourceUrl: SOURCE,
  sourceLastModified: response.headers.get("last-modified"),
  bundledAt: new Date().toISOString(),
  attribution: "Warm space data from Open Innovations and Warm Welcome. Check before travelling.",
  sourceWarnings: invalidCoordinateTokens ? [`Source contained ${invalidCoordinateTokens} invalid NaN coordinate token(s); affected records are skipped.`] : [],
  places,
};
const output = `export const WARM_SPACES = ${JSON.stringify(bundle)};\n`;
writeFileSync(OUT, output);
const bytes = statSync(OUT).size;
console.log(`Wrote ${places.length} warm spaces to ${OUT} (${(bytes / 1024 / 1024).toFixed(2)} MB raw).`);
if (bytes > 2 * 1024 * 1024) {
  throw new Error("Bundled extract exceeds 2 MB raw; stop and reconsider scope per brief.");
}
