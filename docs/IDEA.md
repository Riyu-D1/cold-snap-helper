# Idea spec — Day Five: The Street That Freezes

This is the full product specification. [`DECISION.md`](DECISION.md) records
why this idea was chosen; [`DEVIN-BRIEFS.md`](DEVIN-BRIEFS.md) turns this spec
into build chunks. Where documents conflict, DECISION.md wins.

## One sentence

> Build a check-in plan for one older resident on one street, freeze that
> street 1,000 times, and see whether the plan still finds her on Day Five —
> after the ice has melted and everyone else has stopped checking.

Demo line: **“The ice melts on Tuesday. She still needs someone to knock on
Friday.”**

## The user and the problem

**User:** the person responsible for making sure one older resident is checked
on during a cold snap — an adult child, a neighbour, a street coordinator.
Not a council duty officer, not a clinician, not an emergency service.

**Problem:** attention follows the forecast. Check-ins happen on the coldest
days and stop at the thaw. But cold-related risk peaks days later —
circulatory risk peaks roughly **4–6 days after exposure**, and UKHSA’s
corrected winter 2024–25 figure is **2,788 cold-associated deaths (95% CI
2,149–3,438)**, population-level context only. A check-in plan that looks
fine on the coldest day can quietly fail on Day Five: a missed reply, a dead
phone battery, a neighbour away, nobody with capacity to visit.

**Product promise:** stress-test the plan before the cold snap does. Find the
weakest link, fix it, print the plan for the fridge.

## The journey, step by step

The bundled path is the judging path: it works offline, instantly, with no
postcode, account, or setup. Live data is an optional enhancement.

1. **Meet the resident and street.** First screen: a fictional street of 48
   households (Canvas 2D, houses/windows, one resident highlighted and
   unmistakable), plain-English summary of who she is and what the plan must
   do. SAMPLE badge visible at all times in bundled mode.
2. **Build the plan.** Controls for:
   - check-in timing and channels (e.g. text morning/evening, call, knock);
   - escalation order and delays (text → call → neighbour knock → visit);
   - visit capacity per day;
   - the headline decision: **stop check-ins at the thaw** vs **continue to
     Day Five**.
   A sensible default plan is preloaded so “Run” works with zero setup.
3. **Freeze it 1,000 times.** One button runs 1,000 seeded Monte Carlo cold
   snaps. A representative run animates on the street (play/pause/scrub by
   day; reduced-motion defaults to paused with scrub). Aggregate results
   appear alongside: probability a need is found within 4h / 12h / 24h,
   median time-to-find, probability the highlighted resident is still
   unvisited on Day Five, expected still-unvisited households by day, and a
   daily timeline marking coldest day, thaw day, and peak-need day.
4. **Change one decision.** A/B comparison with **paired random seeds**:
   identical street, weather, and failure streams; only the policy changes.
   The delta is stated in plain English and computed from results, never
   hard-coded.
5. **Fix the weakest link.** Failure-mode ranking (missed reply, unavailable
   neighbour, dead battery, delayed escalation, capacity) with one suggested
   plan change; apply it, re-run with paired seeds, see the delta. Suggestion
   logic is transparent rules from engine outputs, not an LLM.
6. **Print the artefact.** One A4 page, large type: Day Five fridge calendar
   marking coldest day, thaw day, and check-again day; escalation ladder
   (text → call → neighbour knock → visit → 111 → 999; 105 for power cuts);
   fill-in blanks for names/numbers; provenance line (SAMPLE in bundled
   mode). Browser print only, no PDF library.
7. **Optional: use my postcode.** Live forecast weather drives the same
   engine; official UKHSA cold-health alert and nearby warm spaces appear as
   context panels. One click returns to the bundled demo. Every failure state
   (invalid postcode, non-England coverage, API down, rate-limited) is plain
   English and leaves the demo intact.
8. **Optional: December 2022 replay.** Same street, plan, engine, and frozen
   parameters driven by archived historical weather, with documented
   alert/impact windows annotated only where sourced, and at least one honest
   limitation visible. Labelled **weather replay**, never calibration.

A “How do we know?” honesty panel is findable in one click/scroll: how the
simulation works, the lag, paired A/B, provenance labels, parameter
source/assumption counts, replay limits, what is not modelled, and the line:
*“This is a planning stress test, not a prediction about any person or
street.”*

## Simulation model

Deterministic, seeded JavaScript in the browser. No `Math.random()`,
`Date.now()`, or `new Date()` inside simulation code. Randomness comes from
seeded streams (e.g. mulberry32/splitmix32 + FNV-1a hashing) so town
generation, household traits, weather scenario, and failure events stay stable
when policy changes — that stability is what makes the A/B fair.

**Street:** 48 households generated deterministically from a seed, stable IDs,
legible x/y layout, traits including lives-alone, age band, mobility limited,
insulation, heating reliability, phone reliability, neighbour support,
vulnerability, and pre-drawn latent traits. Exactly one highlighted resident
with a stable ID and plain-English profile. The bundled profile is
SAMPLE/assumption; it does not represent a real street or census area.

**Weather contract:**

```text
{
  provenance: "SAMPLE" | "LIVE" | "OFFICIAL",
  source, fetchedAt, place,
  hourly: [{ t, tempC, apparentTempC, precipMm, snowCm, gustKmh }],
  daily:  [{ date, tempMinC, tempMaxC, precipMm, snowCm, gustKmh }]
}
```

Bundled SAMPLE scenario: calm → freeze → thaw → mild tail, long enough for
need to peak after the thaw. Missing/null fields follow documented fill rules
with warnings; weather is never silently invented.

**Model order, per run:**

1. Cold exposure accumulates from weather and household traits.
2. Need-for-visit hazard follows a **lag kernel** over days 0–10, normalised
   to sum to 1, peaking at day 4, 5, or 6. The 4–6 day peak shape is sourced
   (UKHSA evidence); exact weights are labelled assumptions.
3. Scheduled check-ins occur per plan; contact fails stochastically (missed
   reply, dead battery, phone reliability).
4. Missed/no reply triggers escalation after the plan’s delays (neighbour
   availability is stochastic too).
5. Visits join a queue constrained by daily capacity, with deterministic
   priority and tie-breaks.
6. Each need resolves as found/visited or remains **still unvisited**.

Household states: `OK`, `NEEDS_CHECK`, `CONTACTED`, `VISIT_QUEUED`,
`VISITED`, `STILL_UNVISITED`. No medical outcome labels, ever.

**Aggregate outputs:** runs, seed, params version, provenance; found-within
4h/12h/24h probabilities; median/percentile time-to-find; highlighted
resident still-unvisited-on-Day-Five probability; expected still-unvisited by
day; daily demand/checked/visited/unvisited curves; coldest day, thaw day,
peak-need day; failure-mode counts/ranking; one representative seeded run with
daily household states for rendering; warnings.

**Performance:** 1,000 runs × 48 households in under 500 ms on a typical
laptop. Canvas 2D is sufficient; no WebGL, no Web Worker. (A 2,000-agent ×
336-tick benchmark ran in ~21–31 ms in Node during research; compute is not
the bottleneck — review time is.)

**Required properties (tested, see Chunk 1 brief):** determinism; paired A/B
fairness with continue-to-Day-Five strictly better on the bundled sample;
peak need after coldest day and after thaw on the sample; mild weather →
near-zero urgent outcomes; monotonicity in cold and capacity; capacity never
exceeded; probabilities in [0,1]; lag kernel sums to 1 and peaks day 4–6;
malformed inputs produce documented errors/warnings, not silent nonsense.

## Parameters: source or assumption, always

Every parameter lives in one versioned params object as
`{ value, unit, basis: "source" | "assumption", note, sourceUrl? }` and is
mirrored in `docs/ASSUMPTIONS.md` during the build. No magic numbers elsewhere.

Parameters include: lag-kernel weights (peak shape sourced, exact weights
assumption); cold-exposure thresholds and accumulation rates; indoor
temperature decay/heating assumptions if used; missed-reply,
unavailable-neighbour, dead-battery, and delayed-escalation probabilities;
visit duration/capacity defaults; deterioration/need-for-visit hazard
assumptions; thaw definition.

Honesty about the A/B: the result is partly built into the assumptions. Frame
it as a planning stress test that makes the lag visible, not proof of what
will happen. If peak-after-thaw or A/B divergence requires implausible
parameter tuning, stop and report the numbers — do not tune for drama.

## Data sources, endpoints, fallbacks

Verified 10 December 2026. Every user-facing number is labelled **LIVE**,
**OFFICIAL**, **MODELLED**, or **SAMPLE**, with source and timestamp where
applicable. Bundled data is always SAMPLE and never presented as a forecast.

| Source | Route | Rules |
|---|---|---|
| Open-Meteo forecast | `GET https://api.open-meteo.com/v1/forecast?latitude=…&longitude=…&hourly=temperature_2m,apparent_temperature,precipitation,snowfall,wind_speed_10m&daily=temperature_2m_min,temperature_2m_max&forecast_days=16&timezone=Europe/London` | Fetch **directly from the judge’s browser**. A shared server IP hit the daily limit during research; never proxy weather through Render/Vercel. Cache per postcode (1h); on HTTP 429 show cached-with-age or SAMPLE, never a dead end. Label any modelled tail beyond the forecast horizon. |
| Open-Meteo ensemble | `GET https://ensemble-api.open-meteo.com/v1/ensemble?latitude=…&longitude=…&hourly=temperature_2m&models=icon_seamless&forecast_days=14&timezone=Europe/London` | Optional freeze-probability context. 39 member series, cost-weighted: fetch once, reduce immediately, cache hard. First live feature to cut. |
| Open-Meteo archive | `GET https://archive-api.open-meteo.com/v1/archive?latitude=…&longitude=…&start_date=2022-12-05&end_date=2022-12-20&daily=temperature_2m_min,temperature_2m_mean,precipitation_sum&timezone=Europe/London` | Bundle the December 2022 extract in the repo; never fetch live in the demo. Label ERA5 reanalysis: reconstructed weather, not the forecast available at the time. |
| postcodes.io | `GET https://api.postcodes.io/postcodes/{postcode}` | Browser-direct. Coordinates, district, region, country, LSOA/MSOA, IMD rank. **Never compare raw IMD ranks across UK nations** — normalise within nation or England-only with a label. Branch on `country` before UKHSA mapping. |
| UKHSA cold-health alerts | `GET https://ukhsa-dashboard.data.gov.uk/weather-health-alerts/cold`, parse embedded JSON | The documented `cold-alert_headline_matrixNumber` API metric returns empty — do not use it. The page contains a stale all-Green dataset and a current one: select the block with maximum `refresh_date`, assert nine regions, fixture-test. Cache/proxy the ~316 KB page if possible; degrade to last-known + official link. England only; Scotland/Wales/NI get a correct not-covered state, not “no alert”. |
| UKPN live faults | `GET https://ukpowernetworks.opendatasoft.com/api/explore/v2.1/catalog/datasets/ukpn-live-faults/records?limit=100&where=distance(geopoint, geom'POINT(lon lat)', 5km)` | Optional incident panel only. Filter restored/planned; never headline customer counts. London/SE/East only; elsewhere say coverage unavailable, signpost 105. |
| EA flood warnings | `GET https://environment.data.gov.uk/flood-monitoring/id/floods?lat=…&long=…&dist=10` | Optional thaw-context panel. England only, slow beta service: fire-and-forget with timeout and labelled empty state. River levels cut. |
| Warm spaces | `https://warm.open-innovations.org/data/places.geojson` | ~5.31 MB — never fetch/parse whole on demo load. Bundle a pruned extract or lazy-load in live mode only. Attribute Open Innovations/Warm Welcome, “check before travelling”, hours as text only. |

Tests never touch the network: mock or fixture every live API. If a source is
blocked, key-gated, or behaves differently from this spec, implement the
graceful labelled fallback and report — do not scrape around access controls.

## Honesty rules (non-negotiable)

- Outcomes are **“needs a visit”** and **“still unvisited.”** Never predict
  illness, death, or an individual’s health outcome. No real vulnerable-person
  locations.
- December 2022 is a **weather replay**. Households and failures are modelled
  scenarios. The word “calibration” must not appear as a claim.
- The 2,788 figure is population-level context with its confidence interval,
  never a per-postcode or per-person prediction.
- Every parameter: `source` with checkable citation, or `assumption` with
  justification. No fabricated statistics, thresholds, or official-sounding
  claims.
- Escalation routes point to real help: **999 / 111 / 105**. Guidance and
  planning support only; always follow official warnings.
- AI use is disclosed plainly in the submission (see README). No AI model
  decides anything in the product.

## Scope

**In:** one bundled fictional street (48 households, one highlighted
resident); plan builder; two headline levers (stop-at-thaw vs continue to Day
Five; visit capacity); 1,000 seeded Monte Carlo runs with paired A/B; one
representative street animation plus aggregate charts; failure-mode ranking
and one weakest-link re-run; printable fridge calendar/escalation ladder;
optional live UK postcode weather, UKHSA alert, warm spaces; December 2022
replay with assumptions panel.

**Out:** 2,000-household town as headline; gritters, ambulance dispatch,
shelter queues, council allocation; census claims about a real street;
chatbot, SOS theatre, community board, accounts, stored personal data; real
messaging to vulnerable people; individual health/mortality prediction;
runtime dependence on Overpass/OpenStreetMap geometry; any feature that
cannot be understood from the first screen or the demo.

**Stack:** plain HTML/CSS/JS, ES modules, no framework, no TypeScript, no
build step, no new dependencies without asking. Node built-in test runner for
JS tests. UK defaults throughout: postcodes, °C, en-GB dates. No purple
gradients, emoji headings, generic AI-template cards, US ZIP/Fahrenheit/911.
One visual idea: street at dusk, windows cooling blue, warm window =
checked-on. Mobile-first, usable at 360px, tap targets ≥44px, colour never
the only signal, `prefers-reduced-motion` respected.

**Deployment:** Vercel static as the submitted link; Render as mirror and
optional UKHSA cache/proxy. Every proxy-backed panel degrades to a labelled
unavailable state if the proxy is asleep or down. Deploy a preview once the
offline core works; production by Thu 17 Dec; verify logged-out on a phone.

## Fallback

By **21:00 Mon 14 Dec**: one uninterrupted phone-sized offline journey
recorded, product explained aloud in 60 seconds without “agents”,
“calibration”, or “data fusion”. Fail → remove the street renderer, ship the
Care Circle Simulator core on the same engine. Secondary trigger: live data
not cleanly merged by Wed 16 Dec → bundled street + live postcode weather
only; cut incident panels first.

## Demo script outline (4 minutes)

- **0:00–0:10 — app already on screen.** “Everyone stops checking when the
  ice melts. The danger peaks five days later. I built a street you can
  freeze 1,000 times to test whether a check-in plan still finds her on Day
  Five.”
- **0:10–0:35 — the twist.** Timeline passes the thaw while need remains.
  Corrected UKHSA figure with uncertainty, labelled population-level.
- **0:35–1:20 — build the plan.** Resident, check-ins, escalation, capacity.
  A few clicks.
- **1:20–2:20 — freeze it.** 1,000 simulations; representative street,
  reliability results, failure-mode ranking.
- **2:20–3:00 — change one decision.** A/B stop-at-thaw vs continue to Day
  Five; delta in plain English.
- **3:00–3:25 — artefact and evidence.** Fridge calendar; December 2022
  replay and assumptions panel flash.
- **3:25–4:00 — disclosure and close.** Honest Devin/Muse disclosure, what
  Riyansh designed/reviewed/decided, one thing learned, invite judges to try
  the bundled street or their UK postcode.

Record a rough backup take as soon as the Monday core works. Captions on.
SAMPLE labelling visible whenever the bundled path is used.
