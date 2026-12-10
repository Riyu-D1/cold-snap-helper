# Devin briefs — Day Five: The Street That Freezes

These briefs implement the decision in [`DECISION.md`](DECISION.md). Paste the
**Master Preamble plus one chunk** into each Devin session. Do not paste two
chunks into one session unless Riyansh explicitly approves it.

## Schedule

| Date | Riyansh | Devin work |
|---|---|---|
| Thu 10 Dec evening | Fire chunk 1 if time | Chunk 1 running |
| Fri 11 Dec | **No review** — Reverse Engineering due | Chunk 1 may continue |
| Sat 12 Dec | Review/merge chunk 1; fire chunk 2 | Chunk 2 |
| Sun 13 Dec | Review chunk 2 | Fixes |
| Mon 14 Dec | Working offline core; **21:00 fallback gate**; fire chunk 3 if gate passes | Chunk 3 |
| Tue 15 Dec | Review chunk 3; fire chunk 4 | Chunk 4 |
| Wed 16 Dec | Review chunk 4; fire chunk 5 | Chunk 5 |
| Thu 17 Dec | Review chunk 5; fire chunks 6–7 if genuinely parallel-safe | Chunks 6–7 |
| Fri 18 Dec | **Light only** — Biodiversity due | Merge only if clean |
| Sat 19 Dec | Feature freeze morning; video/submission | Chunk 8 docs only |
| Sun 20 Dec | Submit early; deadline 22:00 London | Buffer only |

---

## Master Preamble — paste at the top of every chunk

```text
PROJECT: "Day Five: The Street That Freezes" — Hackstead Winterfest, theme
Winter Emergency Services, solo entry, submit Sun 20 Dec 2026 22:00 London.
Judging: Creativity / Does it work? / How well you explain it, unweighted.

PRODUCT: A bundled fictional street of 48 households loads instantly. One older
resident is highlighted. The user builds a check-in/escalation plan, runs 1,000
seeded Monte Carlo cold-snap simulations with missed replies, unavailable
neighbours, dead batteries, delayed deterioration and limited visit capacity,
then compares "stop check-ins at the thaw" with "continue to Day Five" using
paired random seeds. Output: plain-English reliability results, failure-mode
ranking, and a printable one-page fridge calendar/escalation ladder. Optional
UK postcode mode adds live weather/official context. December 2022 is a
historical-weather replay, NOT calibration. This is a planning stress test,
not a prediction about any real person.

READ FIRST: README.md (front door), docs/DECISION.md (decision and scope),
docs/IDEA.md (full spec: journey, model, endpoints, honesty rules). Where
documents conflict, DECISION.md wins.

REPO CONTEXT (fresh start — read carefully):
- This repo currently contains ONLY documentation: README.md and docs/
  (DECISION.md, IDEA.md, DEVIN-BRIEFS.md). There is no application code, no
  backend, no existing tests, no deploy config. A previous scaffold ("Cold
  Snap Helper") was deliberately removed so the build starts clean from these
  briefs. Do not resurrect it or assume any of it exists.
- You create the structure as the chunks specify: static/ for the site
  (index.html, styles.css, js/ ES modules), tools/ for Node CLI helpers,
  tests-js/ for Node tests, docs/ for ASSUMPTIONS.md and friends.
- Frontend-only by default. The only possible server piece is an optional
  UKHSA cache/proxy in chunk 3; if you build it, keep it tiny and optional,
  and the site must work fully without it.
- Plain HTML/CSS/JS, no framework, no build step, no external fonts/CDN.
- Tests: Node built-in test runner (node --test tests-js/), no network.
- Deployment is Riyansh's job (Vercel static primary, Render mirror). Never
  deploy, never touch hosting accounts, never buy or sign up for anything.

NON-NEGOTIABLE RULES:
1. Deterministic simulation. No Math.random(), Date.now(), or new Date() inside
   simulation code. All randomness comes from seeded streams. Same seed + same
   weather + same plan/policy = identical aggregate results. A/B comparisons use
   paired/common random numbers: changing policy must not reshuffle households or
   re-roll unrelated failures.
2. No new npm/pip dependencies without stopping and asking. No framework, no
   TypeScript, no build step. Plain ES modules in browser; Node built-in test
   runner for JS tests.
3. Provenance on every user-facing number: LIVE / OFFICIAL / MODELLED / SAMPLE,
   plus source and timestamp where applicable. Bundled/sample data is always
   labelled SAMPLE and never presented as a forecast.
4. No invented facts. Every model parameter is labelled "source" with a real,
   checkable citation or "assumption" with a one-line justification. Never
   fabricate a statistic, source, threshold, or official-sounding claim.
5. Outcomes are "needs a visit" and "still unvisited." Never predict illness,
   death, or an individual's health outcome. No real vulnerable-person locations.
   Escalation routes point to real help: 999 / 111 / 105.
6. No login, accounts, stored personal data, real messaging, chatbot headline,
   SOS theatre, community board, ambulance dispatch, gritter/shelter allocation,
   or council-duty-officer framing.
7. UK defaults: postcodes, °C, en-GB dates. No purple gradients, emoji headings,
   generic AI-template cards, US ZIP/Fahrenheit/911 defaults.
8. Scope discipline: do only this chunk. Put outside-scope suggestions in the PR
   description under "Not done / suggested"; do not build them. If the chunk is
   becoming more than roughly 800 changed lines of non-test code, stop and propose
   a split.
9. One branch per chunk, one PR. PR description must contain: what changed and
   why; files touched; exact test commands and output summary; how Riyansh can
   see it working in under two minutes; assumptions; anything unverified. Never
   claim a test passed unless you ran it. Never merge your own PR.
10. Tests never touch the network. Mock or fixture live APIs. If a source is
    blocked, key-gated, or behaves differently from the brief, stop and report;
    implement the graceful labelled fallback instead. Do not scrape around access
    controls.
11. Copy is plain English a grandparent understands. Flag every factual/health
    claim in the PR description for Riyansh to verify or rewrite.

STOP AND REPORT, rather than improvise, if: tests break for reasons you
do not understand; a data source differs from the brief; you need a secret, key,
account, or payment; the design requires deleting existing functionality; or an
acceptance test cannot pass without weakening it.
```

---

## Chunk 1 — Monte Carlo plan engine, pure and tested

**Fire:** Thu 10 Dec evening or Fri 11 Dec. **Review:** Sat 12 Dec.  
**Branch:** `dayfive/01-sim-engine`

```text
[Paste Master Preamble]

TASK: Build the deterministic Monte Carlo engine for Day Five: The Street That
Freezes. Pure JavaScript modules only: no UI, no network, no rendering. This is
the heart of the product. Explainability, paired A/B fairness, and honest
assumptions matter more than cleverness.

FILES TO CREATE:
- static/js/sim/rng.js
  Seeded RNG (mulberry32 or splitmix32) plus FNV-1a string hashing.
  Export hashSeed(str), createRng(seed), and rngStream(seed, streamName).
  Streams must let town generation, household traits, weather scenario, and
  failure events remain stable when policy changes.

- static/js/sim/params.js
  Export PARAMS_VERSION and one PARAMS object. Every entry is:
  { value, unit, basis: "source" | "assumption", note, sourceUrl? }.
  Include at least:
  * lag-kernel weights for days 0–10, peak at day 4, 5, or 6, normalised to 1.
    Basis: source for the 4–6 day peak shape from UKHSA evidence in
    docs/DECISION.md; exact weights are assumptions.
  * cold-exposure thresholds and accumulation rates;
  * indoor-temperature decay/heating assumptions if used;
  * missed-reply, unavailable-neighbour, dead-battery, delayed-escalation
    probabilities;
  * visit duration/capacity defaults;
  * deterioration/need-for-visit hazard assumptions;
  * thaw definition.
  No parameter may be buried as a magic number elsewhere.

- static/js/sim/street.js
  generateStreet({ seed, householdCount = 48, profile }) returns deterministic
  households with stable IDs, x/y positions on a legible street layout, opted-in
  status, livesAlone, ageBand, mobilityLimited, insulation, heatingReliable,
  phoneReliability, neighbourSupport, vulnerability, and pre-drawn latent traits.
  Exactly one highlighted resident, with a stable ID and plain-English profile.
  The bundled profile is SAMPLE/assumption. Do not claim it represents a real
  street or census area.

- static/js/sim/weather-scenarios.js
  Weather contract:
  {
    provenance: "SAMPLE" | "LIVE" | "OFFICIAL",
    source, fetchedAt, place,
    hourly: [{ t, tempC, apparentTempC, precipMm, snowCm, gustKmh }],
    daily: [{ date, tempMinC, tempMaxC, precipMm, snowCm, gustKmh }]
  }
  Include a bundled SAMPLE scenario: calm -> freeze -> thaw -> mild tail, long
  enough to show need peaking after the thaw. Validate missing/null fields with
  documented fill rules and warnings; never silently invent weather.

- static/js/sim/engine.js
  Export runMonteCarlo({ street, weather, plan, policy, runs = 1000, seed })
  and runRepresentative(...) or an equivalent clearly documented API.
  Plan contract must cover:
  * check-in times/channels;
  * escalation order and delays;
  * visit capacity per day;
  * stopAtThaw boolean;
  * continueUntilDay / Day Five tail.
  Policy comparison must support paired seeds/common random numbers.
  Model, in documented order:
  1. cold exposure from weather and household traits;
  2. lagged need-for-visit hazard using the lag kernel;
  3. scheduled check-ins and stochastic contact failures;
  4. escalation after missed/no reply;
  5. visit queue constrained by capacity, deterministic priority/tie-breaks;
  6. resolution or still-unvisited state.
  Household states: OK, NEEDS_CHECK, CONTACTED, VISIT_QUEUED, VISITED,
  STILL_UNVISITED. Do not use medical outcome labels.
  Aggregate result must include:
  * runs, seed, paramsVersion, provenance;
  * probability a need is found within 4h, 12h, 24h;
  * median/percentile time to find;
  * probability highlighted resident is still unvisited on Day Five;
  * expected still-unvisited households by day;
  * daily demand/checked/visited/unvisited curves;
  * coldest day, thaw day, peak-need day;
  * failure-mode counts/ranking;
  * one representative seeded run with daily household states for rendering;
  * warnings.
  Performance target: 1,000 runs for 48 households completes in under 500 ms on
  a typical laptop; report measured time. Avoid storing every event from every
  run unless needed for aggregates.

- tools/sim-summary.mjs
  CLI: node tools/sim-summary.mjs [--seed X] [--runs 1000]
  Prints a plain-text comparison of stop-at-thaw versus continue-to-Day-Five:
  found within 4/12/24h, still unvisited on Day Five, peak-need day, coldest
  day, thaw day, top failure modes. This is Riyansh's 30-second sanity check and
  the source of demo numbers.

- tests-js/sim.test.mjs
  Node built-in test runner. Required tests:
  a) determinism: identical inputs -> identical aggregates and representative
     states; different seed -> different failures/town where expected.
  b) paired A/B fairness: same street/weather/failure streams; only policy
     changes; continue-to-Day-Five has still-unvisited <= stop-at-thaw, and
     strictly lower on bundled sample.
  c) Day Five property: on bundled sample, peak need occurs after coldest day
     and after thaw; peak demand exceeds coldest-day demand.
  d) mild weather: no or near-zero urgent/still-unvisited outcomes.
  e) monotonicity: colder weather does not reduce need; more visit capacity does
     not worsen time-to-find/still-unvisited.
  f) capacity: visits per day never exceed capacity; probabilities in [0,1];
     failure counts reconcile with runs.
  g) lag kernel sums to 1 within 1e-9 and peaks day 4–6.
  h) no Math.random/Date.now/new Date in static/js/sim/*.
  i) malformed weather/plan inputs produce documented errors or warnings, not
     silent nonsense.
  j) highlighted resident is present and tracked separately.

- docs/ASSUMPTIONS.md
  Mirror params.js in a readable table: parameter, value, basis, note/source.
  State at the top: planning stress test, not a prediction; list what is not
  modelled, including individual health outcomes, real addresses, ambulance
  dispatch, gritting, shelter allocation, and real messaging.

NON-GOALS: no HTML/CSS/UI; no fetching; no other files beyond those listed;
no town of 2,000; no gritters/ambulances/shelters; no calibration claims.

ACCEPTANCE — run and paste output in PR:
- node --test tests-js/
- node tools/sim-summary.mjs
  Quote coldest day, thaw day, peak-need day, both policies' still-unvisited
  results, and runtime.

REVIEW CHECKLIST FOR RIYANSH — include pre-answered in PR:
[ ] Can I explain paired A/B fairness and the lag kernel in my own words?
[ ] Does the sample actually peak after thaw without contorted parameters?
[ ] Is every parameter source-or-assumption labelled?
[ ] Is the diff reviewable in one sitting with no UI/network creep?

STOP CONDITIONS: If peak-after-thaw or A/B divergence requires implausible
parameter tuning, stop and report the numbers. Do not tune for drama beyond the
labelled assumptions.
```

**Saturday gate:** if the engine’s Day Five property or A/B divergence is not
clean, simplify the model before UI work. Do not carry a mushy engine forward.

---

## Chunk 2 — Street UI, plan builder, A/B, calendar: offline working core

**Fire:** Sat 12 Dec after chunk 1 merges. **Review:** Sun 13 / Mon 14 Dec.  
**Branch:** `dayfive/02-street-ui`

```text
[Paste Master Preamble]

TASK: Make the chunk-1 engine visible and playable entirely from bundled SAMPLE
data. After this chunk, the full demo journey works offline on a phone:
street/resident visible -> build/load plan -> run 1,000 simulations -> compare
stop-at-thaw with continue-to-Day-Five -> print calendar.

FILES:
- static/js/render/street-canvas.js
  Canvas 2D renderer, not one DOM node per household. Draw 48 households as
  houses/windows on a legible street; highlighted resident unmistakable.
  Colour is never the only signal: legend, labels, counts, and shape/outline
  differences. Handle devicePixelRatio (cap at 2), resize, and 360px width.
  Export a small renderer API taking household states and day/time.

- static/js/ui/dayfive.js
  Journey controller using bundled sample weather and fixed demo seed.
  Required UI:
  * headline and one-sentence pitch;
  * resident/street summary in plain English;
  * plan controls: check-in timing/channel, escalation order/delay, visit
    capacity, stop-at-thaw versus continue-to-Day-Five;
  * Run 1,000 simulations button;
  * representative-run play/pause/scrub by day;
  * A/B comparison with paired seeds and delta stated in households/probability,
    computed from results, never hard-coded;
  * reliability results: found within 4/12/24h, still unvisited Day Five;
  * failure-mode ranking;
  * daily timeline marking coldest day, thaw, and Day Five peak;
  * visible SAMPLE badge at all times in bundled mode;
  * short "How do we know?" honesty panel linking/summarising ASSUMPTIONS.
  Respect prefers-reduced-motion: default paused with scrub.
  State comes from precomputed representative frames; scrubbing backwards is exact.

- Printable calendar
  One A4 page, large type, generated from current plan/run. Mark coldest day,
  thaw day, and Day Five check-again day. Include escalation ladder:
  text -> call -> neighbour knock -> visit -> 111 -> 999; 105 for power cuts.
  Fill-in blanks for names/numbers. Provenance line must say SAMPLE for bundled
  mode. Browser print only; no PDF library.

- static/index.html
  Create the page: Day Five journey is the whole product (no other sections
  to preserve — fresh repo). Load as <script type="module">. If the module
  fails to load, show a plain-English message, never a blank page.

- static/styles.css
  Create Day Five styles. Mobile-first, no horizontal scroll at 360px, tap
  targets >=44px, readable without zoom. One visual idea: street at dusk,
  windows cooling blue, warm window = checked-on. No purple gradient/template
  cards.

- tests-js/ui-logic.test.mjs
  Pure-logic tests only: A/B delta derivation, timeline marker derivation,
  calendar derivation, failure-mode sorting, frame/day indexing. No DOM mocking
  framework.

NON-GOALS: no live data/postcode mode yet; no December 2022 replay yet; no
service worker; no design polish beyond clean, legible, memorable.

ACCEPTANCE:
- node --test tests-js/
- Manual steps/results in PR: serve static/ (e.g. python3 -m http.server);
  load page; disable network after load; complete full journey offline;
  print calendar works.
- A/B numbers match tools/sim-summary.mjs for same seed/plan.
- 360px check: no horizontal scroll; controls usable; highlighted resident and
  Day Five marker legible.
- Report load-to-street time and added JS payload. No external fonts/CDN.

REVIEW CHECKLIST FOR RIYANSH:
[ ] Ten-second test: stranger knows what it is and what to press.
[ ] Day Five moment is obvious without narration.
[ ] SAMPLE badge impossible to miss; every number has provenance.
[ ] I can explain the product aloud in 60 seconds.
```

### Fallback gate — Mon 14 Dec, 21:00

Continue with the Street only if Riyansh can record the uninterrupted
phone-sized offline journey in `DECISION.md` and explain it in 60 seconds
without “agents,” “calibration,” or “data fusion.”

If it fails, Devin’s next brief is **Care Circle core**, reusing chunk 1’s
engine, failure modes, escalation logic, and calendar, but removing the street
renderer. Do not spend 15–16 Dec rescuing visuals.

---

## Chunk 3 — Live postcode context with graceful failure

**Fire:** Mon 14 Dec evening only if fallback gate passes. **Review:** Tue 15 Dec.  
**Branch:** `dayfive/03-live-context`

```text
[Paste Master Preamble]

TASK: Add optional UK postcode context without endangering the bundled offline
journey. Live weather drives the same engine. Official/context panels fail
independently and honestly.

ARCHITECTURE RULES:
- Fetch postcodes.io and Open-Meteo directly from the browser. Do NOT proxy
  Open-Meteo through Render/Vercel: shared egress IPs hit Open-Meteo rate limits.
- Cache forecast per postcode for one hour. On HTTP 429 or network failure, show
  cached data with age or return to SAMPLE; never show a dead-end error screen.
- UKHSA page JSON may use a small caching proxy (e.g. a Vercel serverless
  function) because the page is large and parsing is fragile. There is no
  existing backend — if a proxy cannot be kept tiny and optional, skip it and
  ship the link-only/last-known panel. If proxy is absent/down, panel shows
  last-known if available plus official link, labelled unavailable/stale.
  Simulation never blocks on it.
- Frontend API base must be configurable (window.DAYFIVE_API_BASE, default same
  origin) so static Vercel hosting works with optional Render proxy.

LIVE WEATHER:
- static/js/live/weather-live.js
  Postcode -> https://api.postcodes.io/postcodes/{postcode} -> coordinates,
  district, region, country, LSOA/MSOA, IMD rank.
  Then browser-direct Open-Meteo forecast:
  https://api.open-meteo.com/v1/forecast?latitude=…&longitude=…&
  hourly=temperature_2m,apparent_temperature,precipitation,snowfall,wind_speed_10m&
  daily=temperature_2m_min,temperature_2m_max&forecast_days=16&
  timezone=Europe/London
  Map into engine weather contract with provenance LIVE, source, fetchedAt.
  If forecast horizon ends before consequence tail, label the modelled tail
  separately; do not pretend forecast data exists beyond its horizon.
  IMD: never compare raw ranks across UK nations. Either normalise percentile
  within nation with documented denominators or show England-only context. Do not
  use IMD to invent household traits unless mapping is labelled assumption.
  Ensemble freeze probability is optional and first to cut. If implemented, fetch
  once, reduce to daily member minima, cache, degrade silently.

OFFICIAL/CONTEXT PANELS:
- UKHSA cold-health alerts, England only.
  Do NOT use documented cold-alert_headline_matrixNumber API metric; it returns
  empty. Parse https://ukhsa-dashboard.data.gov.uk/weather-health-alerts/cold
  embedded JSON. Page contains stale and current datasets: select block with
  maximum refresh_date, assert nine regions, fixture-test with a saved two-block
  sample. Branch on country first; Scotland/Wales/NI get correct not-covered
  state, not "no alert."
- Warm spaces.
  Source https://warm.open-innovations.org/data/places.geojson is ~5.3 MB.
  Do not fetch/parse full file on initial demo load. Bundle a pruned extract or
  lazy-load only in live mode. Show nearest five, attribution, source date, and
  "check before travelling." Display hours as text; do not parse messy hours for
  logic. Stop and report if bundled extract exceeds ~2 MB raw.
- Optional only if core is already clean: UKPN faults and EA flood warnings as
  context panels. UKPN: filter restored/planned, coverage-label London/SE/East,
  never headline customer counts. EA: use /id/floods, England only, timeout and
  labelled empty state. Neither may block simulation. River levels are cut.

FILES:
- static/js/live/weather-live.js
- static/js/live/panels.js
- api/ukhsa.js (serverless function) only if UKHSA proxy is implemented.
  Proxy response schema: { status: ok|empty|unavailable|out_of_coverage,
  provenance, checkedAt, items, message }. Cache 15–60 min, upstream timeout 5s,
  never raise raw upstream errors to client.
- tools/build-warm-spaces.mjs if bundling/pruning warm spaces.
- tests-js/live.test.mjs for weather mapping, cache/429 behaviour, IMD nation
  handling, UKHSA max-refresh parser, haversine nearest-five, panel states.

UI:
- "Use my postcode" is secondary to bundled street.
- LIVE badge + fetch timestamp replaces SAMPLE only for live weather.
- One-click return to bundled demo.
- Invalid postcode, Scotland/Wales/NI coverage, API down, and proxy down all have
  plain-English states and leave demo intact.

NON-GOALS: Met Office RSS, Carbon Intensity, TfL, runtime Overpass, accounts,
storing postcodes, real messaging, new simulation systems.

ACCEPTANCE:
- node --test tests-js/
- Manual matrix in PR: EN4 8TN live; IV2 3BW Scotland labels; one Welsh postcode;
  invalid postcode; Open-Meteo blocked/429 simulated; proxy killed; all network
  off bundled journey unchanged.
- UKHSA fixture test proves current Yellow block wins over stale Green block.
- Report fetch count, payload sizes, cache behaviour, timestamps Europe/London.

STOP CONDITIONS: UKHSA route needs anything beyond public page JSON -> link-only
panel. Any source needs key/account/payment -> signposting only. CORS/proxy issue
requires restructuring core -> stop and report.
```

**Secondary gate, Wed 16 Dec:** if live context is not clean, ship bundled
street plus live postcode weather only. Cut incident panels first.

---

## Chunk 4 — December 2022 replay, weakest-link loop, honesty panel

**Fire:** Tue 15 Dec. **Review:** Wed 16 Dec.  
**Branch:** `dayfive/04-replay-honesty`

```text
[Paste Master Preamble]

TASK: Add December 2022 historical-weather replay and make the product's
evidence and limits impossible to miss. This is not calibration and must never
be labelled as such.

FILES/SCOPE:
- tools/fetch_archive.py
  One-off script to fetch Open-Meteo archive hourly weather for a documented
  December 2022 window and emit a bundled JS/JSON data file with metadata:
  source, coordinates, fetched date, and "ERA5 reanalysis — reconstructed
  weather, not the forecast available at the time." Choose dates from documented
  event timing and justify them. Bundle data; never fetch archive live in demo.
- Replay mode UI
  Same street, plan, engine, and frozen parameters driven by archived weather.
  Timeline annotates documented alert/impact windows only where sourced.
  Show coldest day, thaw, modelled peak-need day, and where timing differs from
  documented windows. Include at least one honest limitation/miss. Do not score
  against invented casualty, ambulance, shelter, or household ground truth.
- Weakest-link improvement loop
  From failure-mode ranking, let user apply one suggested plan change (for
  example add neighbour escalation, extend check-ins, increase visit capacity),
  re-run with paired seeds, and show delta. Suggestion logic must be transparent
  rules from engine outputs, not an LLM recommendation.
- "How do we know?" panel
  Plain-English explanation of simulation, lag, paired A/B, provenance,
  parameter source/assumption counts, December 2022 replay limits, not-modelled
  list, and: "This is a planning stress test, not a prediction about any person
  or street." Findable in one click/scroll.
- docs/REPLAY.md
  Sources/URLs/access dates for archive data and documented windows; method;
  numbers generated from same run as UI; known errors; parameter-freeze log.
  Any parameter change after seeing replay results must be logged with reason
  and re-run numbers. Silent tuning invalidates the honesty pitch.
- tests-js/replay.test.mjs
  Archive fixture validates weather contract; replay peaks after coldest day;
  weakest-link suggestion derivation; paired re-run delta; UI/docs shared numbers
  where feasible.

NON-GOALS: second historical event, ML, threshold retuning, forecast-skill
claims, casualty modelling, new data panels.

ACCEPTANCE:
- node --test tests-js/
- Replay works offline from bundled data.
- Every documented window has a citation Riyansh can open.
- UI says historical weather + modelled households; nowhere says calibration.
- At least one limitation/miss is visible without hunting.

STOP CONDITIONS: documented windows cannot be sourced -> narrow annotations to
what can be sourced and say so. Archive gaps -> report; do not interpolate
silently.
```

---

## Chunk 5 — Design, accessibility, mobile, offline shell

**Fire:** Wed 16 Dec. **Review:** Thu 17 Dec.  
**Branch:** `dayfive/05-design-a11y`

```text
[Paste Master Preamble]

TASK: Make the finished journey look designed, work for everyone, and survive a
judge's phone. No new product features.

SCOPE:
- Design pass: one visual idea (street at dusk, windows cooling blue, warm =
  checked-on), type scale, spacing, restrained palette, street canvas as hero.
  Anti-template check: no purple gradient, emoji headings, generic cards, stock
  hero.
- Accessibility: full keyboard journey; visible focus; aria-live metric updates
  polite/throttled; canvas text alternative via real DOM day summary/metrics;
  colour-blind-safe states plus legend/counts; large-text toggle persisted
  locally; prefers-reduced-motion; tap targets >=44px; AA body contrast.
- Mobile: 360px one-handed journey; A/B stacked with sticky delta; timeline
  markers for thaw/Day Five never hidden by wrapping/scrolling.
- Offline: service worker only if update behaviour can be verified. Cache app
  shell + bundled data with versioned cache; never serve stale LIVE data as
  fresh. If service-worker risk outweighs benefit, say so and ship without it.
- Performance: report JS/data payload; street visible under 1s locally and on
  throttled mobile profile; no layout shift when optional panels load.
- Screenshot list: 8–12 captioned screenshots, each making one argument, for
  Devpost gallery. Capture if tooling allows; otherwise list exact states for
  Riyansh to capture.

ACCEPTANCE:
- node --test tests-js/
- Manual matrix: keyboard-only, 360px, large text, reduced motion, offline
  reload if service worker shipped, print calendar output.
- No console errors on judge path.

STOP CONDITIONS: design requires engine/UI contract restructuring -> propose
minimal alternative. Service-worker update behaviour unverifiable -> drop it.
```

---

## Chunk 6 — Hardening, claims audit, deploy preparation

**Fire:** Thu 17 Dec, parallel with chunk 5 only if files do not overlap.  
**Review:** Thu evening / Fri 18 Dec light.  
**Branch:** `dayfive/06-hardening-deploy-prep`

```text
[Paste Master Preamble]

TASK: Break the product before judges do and prepare deployment. Riyansh
deploys; Devin does not. Fix only breakage and judge-path friction.

SCOPE:
- Failure drills documented with results: all APIs down; Open-Meteo 429; proxy
  down; slow network; invalid postcode; Scottish/Welsh/NI postcode; empty
  UKHSA/EA states; warm-space data missing; JS module failure leaves a
  plain-English message, not a blank page.
- Determinism audit: grep proof no Math.random/Date.now in sim; same seed/plan
  twice gives identical aggregates; paired A/B baseline immutability after all
  chunks.
- Claims audit: every number in UI, README, docs, and submission draft traced to
  a run, test, or citation. List claim + source in PR. Flag untraceable claims
  for deletion. If feasible under one hour, add tools/check-claims.mjs that fails
  when quoted simulation/replay numbers diverge from a fresh run.
- Deploy prep:
  * Vercel static primary: config/rewrites so /, /static/*, JS modules, and
    bundled data return 200; configurable DAYFIVE_API_BASE.
  * Render mirror/optional proxy: create render.yaml if used; document
    free-tier spin-down.
  * docs/DEPLOY.md: click-by-click runbook for Riyansh, logged-out verification,
    phone verification, rollback/mirror swap, pre-judging check routine.
- README refresh draft with placeholders for Riyansh's words. Remove any old
  claim that he personally wrote all code/tests; final disclosure must accurately
  describe Devin/Muse use and his design/review decisions.

NON-GOALS: deploying, accounts, analytics/tracking, SEO beyond title/meta,
features, redesign.

ACCEPTANCE:
- node --test tests-js/
- Failure-drill matrix complete.
- Fresh-browser judge path under 60 seconds interaction, no console errors.
- DEPLOY.md sufficient for Riyansh to deploy without asking Devin anything.

STOP CONDITIONS: drill reveals engine-level breakage -> report reproduction;
scope decision belongs to Riyansh.
```

---

## Chunk 7 — Freeze pack, docs and verification only

**Fire:** Sat 19 Dec morning.  
**Branch:** `dayfive/07-freeze-pack`

```text
[Paste Master Preamble]

TASK: Feature freeze is in effect. Documentation and verification only. Any code
change needs Riyansh's explicit approval and a failing-test or judge-path
breakage justification.

SCOPE:
- Re-run simulation summary and replay; update README/docs/submission numbers so
  every quoted number matches final code. Freeze PARAMS_VERSION.
- docs/BRIEFS-LOG.md: index chunks 1–6 with PR links and placeholders for what
  Riyansh changed/rejected in review. This is evidence behind AI disclosure.
- Submission checklist: logged-out live link; judge path under one minute;
  SAMPLE labelling; public repo; secret grep; licence; captioned screenshots;
  thumbnail showing street/Day Five moment; video captions; description
  placeholders replaced by Riyansh.
- Devpost description final draft based on docs/DECISION.md, preserving
  [RIYANSH: ...] placeholders rather than polishing them away.

ACCEPTANCE: every checklist item pass/fail with evidence; zero feature diffs.
```

---

## If fallback gate fails — Care Circle compressed briefs

Do not fire these unless the Monday 14 Dec gate fails.

### C1 — Care Circle core

Reuse chunk 1 engine. Remove street renderer from headline journey. Build plan
builder, escalation engine, 1,000-run reliability results, failure-mode ranking,
and printable calendar. Acceptance: offline phone journey and 60-second
explanation by Tue 15 Dec evening.

### C2 — Failure library and fix loop

Add missed call, dead battery, neighbour away, “I’m fine” masking decline,
delayed escalation; weakest-link suggestion and paired re-run. Acceptance:
reliability improvement is computed, not hard-coded; assumptions labelled.

### C3 — Accessibility, hardening, freeze

Large text, keyboard, mobile, offline bundled path, claims audit, deploy prep,
README/disclosure, video/submission. Feature freeze Sat 19 Dec morning remains
unchanged.
