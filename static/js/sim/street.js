import { PARAMS } from "./params.js";
import { rngStream } from "./rng.js";

const HOUSEHOLDS_PER_SIDE = 24;
const HIGHLIGHTED_INDEX = 19;

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

function chooseAgeBand(draw, rates) {
  if (draw < rates.age85plus) return "85+";
  if (draw < rates.age85plus + rates.age75to84) return "75-84";
  return "65-74";
}

export function generateStreet({ seed = "dayfive-sample", householdCount = 48, profile = "bundled-sample" } = {}) {
  if (!Number.isInteger(householdCount) || householdCount < 1 || householdCount > 96) {
    throw new TypeError("householdCount must be an integer between 1 and 96");
  }

  const stream = rngStream(seed, `street:${profile}`);
  const rates = PARAMS.streetTraitRates.value;
  const weights = PARAMS.vulnerabilityWeights.value;
  const highlightedIndex = Math.min(HIGHLIGHTED_INDEX, householdCount - 1);
  const households = [];

  for (let index = 0; index < householdCount; index += 1) {
    const side = index % 2;
    const positionOnSide = Math.floor(index / 2);
    const xJitter = (stream.next() - 0.5) * 1.3;
    const yJitter = (stream.next() - 0.5) * 3.2;
    const ageDraw = stream.next();
    let ageBand = chooseAgeBand(ageDraw, rates);
    let livesAlone = stream.next() < rates.livesAlone;
    let mobilityLimited = stream.next() < rates.mobilityLimited;
    const poorInsulation = stream.next() < rates.poorInsulation;
    const unreliableHeating = stream.next() < rates.unreliableHeating;
    const phoneReliability = clamp01(0.55 + stream.next() * 0.42);
    const neighbourSupport = clamp01(0.28 + stream.next() * 0.64);
    const latentColdSensitivity = stream.next();
    const latentContactVariation = stream.next();
    const latentVisitUrgency = stream.next();
    const highlighted = index === highlightedIndex;

    if (highlighted) {
      ageBand = "75-84";
      livesAlone = true;
      mobilityLimited = true;
    }

    let vulnerability = weights.base + weights.latentScale * latentColdSensitivity;
    if (livesAlone) vulnerability += weights.livesAlone;
    if (mobilityLimited) vulnerability += weights.mobilityLimited;
    if (poorInsulation) vulnerability += weights.poorInsulation;
    if (unreliableHeating) vulnerability += weights.unreliableHeating;
    if (ageBand === "75-84") vulnerability += weights.age75to84;
    if (ageBand === "85+") vulnerability += weights.age85plus;
    vulnerability = clamp01(vulnerability);

    households.push({
      id: `H${String(index + 1).padStart(3, "0")}`,
      index,
      highlighted,
      x: 4.5 + positionOnSide * 3.85 + xJitter,
      y: side === 0 ? 25 + yJitter : 72 + yJitter,
      side,
      optedIn: highlighted || stream.next() < rates.optedIn,
      livesAlone,
      ageBand,
      mobilityLimited,
      insulation: poorInsulation ? "poor" : "adequate",
      heatingReliable: !unreliableHeating,
      phoneReliability,
      neighbourSupport,
      vulnerability,
      latent: {
        coldSensitivity: latentColdSensitivity,
        contactVariation: latentContactVariation,
        visitUrgency: latentVisitUrgency,
      },
    });
  }

  const highlightedResident = households.find((household) => household.highlighted);
  return {
    seed,
    profile,
    provenance: "SAMPLE",
    source: "Bundled fictional street generated from fixed assumptions; not a real street or census area.",
    householdCount,
    households,
    highlightedResidentId: highlightedResident.id,
    residentProfile: {
      id: highlightedResident.id,
      name: "Mrs A",
      summary: "Mrs A is 82, lives alone, uses a walking frame, and has one neighbour who usually helps. This is a fictional SAMPLE resident.",
      ageBand: highlightedResident.ageBand,
      livesAlone: highlightedResident.livesAlone,
      mobilityLimited: highlightedResident.mobilityLimited,
    },
  };
}
