import { runMonteCarlo } from "../sim/engine.js";
import { generateStreet } from "../sim/street.js";

self.addEventListener("message", (event) => {
  try {
    const { weather, plan, stopAtThaw, runs, seed, streetSeed } = event.data;
    const street = generateStreet({ seed: streetSeed });
    const result = runMonteCarlo({
      street,
      weather,
      plan,
      policy: { stopAtThaw },
      runs,
      seed,
    });
    self.postMessage({ result });
  } catch (error) {
    self.postMessage({ error: error?.message || "simulation worker failed" });
  }
});
