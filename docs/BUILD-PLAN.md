# Build plan — Day Five: The Town That Freezes (10 Dec 2026)

The pick from IDEAS-2.md, planned against the real constraints: solo, school
first (Reverse Engineering due **Fri 11 Dec**, Biodiversity due **Fri 18 Dec**),
unlimited Devin build capacity, deadline **Sun 20 Dec 22:00 London**, demo =
3–5 min video + live link judged cold, no login. **This is a plan for
Riyansh's decision — nothing pivots or gets deleted until he says so.** The
existing Cold Snap Helper scaffold (postcode engine, risk logic, severe-sample
mode, tests, printable plan) is reused, not discarded.

## The product in one journey

Postcode in → your town loads (households by vulnerability, live forecast +
official alerts fused) → press play: 14 days in fast-forward, ice, indoor
cold, shelter beds, Day Five peak after the thaw → rewind, change one decision
(check-in rota / grit timing / shelter threshold), A/B towns diverge → print
the Day Five fridge calendar from this run. Calibration mode replays
December 2022 through the same town with assumptions and error shown.

**Complexity budget:** one journey, three deep systems — (1) agent-based town
simulation, (2) multi-source live fusion with provenance labels, (3) backtest
calibration. Everything else is cut (see cut list). Complexity lives as
*evidence* surfaced in a "How do we know?" panel, not as extra tabs.

## Architecture guardrails (demo reliability first)

- **Client-side simulation, deterministic seed.** Once weather is fetched (or
  the bundled snapshot loads), the sim needs no network. Same seed = same town
  = rehearsable video.
- **Bundled demo town + weather snapshot** ships in the repo. Live postcode is
  an enhancement, badged LIVE with fetch timestamp; bundled path badged SAMPLE.
  The video must succeed with every external API down.
- **Provenance on every number:** LIVE / OFFICIAL / MODELLED / SAMPLE + source
  + timestamp. Graceful empty states ("No Met Office warnings in force —
  checked 14:02"; "UKPN power-cut data covers London/SE/East — outside that,
  call 105").
- **Deterministic engine, AI explains:** "The model reads, the code decides"
  (the Overturn formula, RESEARCH-2.md). No LLM in the risk path; any
  generated text is templated from engine outputs.
- **No login, no accounts, no stored personal data.** Loads instantly, works
  on a phone, large-text mode, printable one-pager.
- **Anti-template design:** no purple gradient, no emoji headings, no generic
  cards, no US defaults (postcode, °C, 999/105/111). One visual idea: a town
  at dusk, windows going cold blue, one warm window = checked-on. Copy written
  by Riyansh; AI tightens only.

## Data stack (all verified live 10 Dec — RESEARCH-2.md)

1. **postcodes.io** — coords, council, region, LSOA, IMD rank (glue).
2. **Open-Meteo forecast + ensemble + archive** — freeze probability
   ("31/39 members below 0°C"), Dec 2022/2018 replay. Cache ensemble hard.
3. **UKHSA cold-health alerts** via dashboard page JSON (documented API metric
   returns empty — trap). England-only, label it. Fallback: last-known +
   dashboard link.
4. **UKPN live faults** (keyless; London/SE/East only, label coverage) +
   **EA flood warnings/river levels** (England) — live incident layer.
5. **Warm spaces GeoJSON bundled** (9,039; attribute + "check before
   travelling") + **bundled Census age/IMD** for demo towns — vulnerability →
   action. Met Office RSS via server proxy if time; Carbon Intensity/TfL
   optional panels. **Never** runtime Overpass (502 on 10 Dec) — bundle geometry.

## Devin chunk plan (each chunk = one brief, tests, PR Riyansh reviews)

Devin capacity is unlimited; Riyansh's review time is not. Chunks are sized so
each lands reviewable in an evening, with acceptance tests written into the brief.

**Phase 0 — Fri 11 Dec: no build.** Reverse Engineering hand-in. At most:
approve this plan, fire Devin chunk 1 brief before bed.

**Phase 1 — working core by Mon 14 Dec**
1. Simulation engine (pure, tested): household agents + vulnerability
   archetypes, indoor thermal decay, ice/grit state, shelter beds, ambulance
   demand curve, Day Five lag kernel (peak day 4–6, tail to ~day 10, UKHSA
   shape). Seeded RNG. Unit tests incl. "risk peaks after thaw" property test.
2. Town renderer: bundled demo town, household dots, play/pause/scrub 14 days,
   forecast strip, A/B fork with one decision lever (check-in rota stop/start).
   *Acceptance: full demo journey runs offline from bundled data.*

**Phase 2 — live fusion + calibration, Tue 15 – Wed 16 Dec**
3. Live postcode path: postcodes.io → Open-Meteo forecast/ensemble → UKHSA
   alert → UKPN/EA incident layer → warm-space lookup; provenance badges,
   empty states, cached fallbacks, coverage labels.
4. Calibration mode: Dec 2022 archive weather drives the same town;
   assumptions panel (every parameter source-or-assumption); scorecard vs
   documented impacts (alert windows, thaw burst-pipe period) incl. where the
   model is wrong. Leak-discipline test if any "forecast" claim is made —
   label ERA5 reanalysis honestly.
5. Decision levers 2–3 (grit timing, shelter threshold) + printable Day Five
   fridge calendar with escalation ladder (text → call → neighbour → visit →
   999) generated from the run.

**Phase 3 — polish + proof, Thu 17 – Fri 18 Dec (Biodiversity due 18th: light)**
6. Accessibility + design pass (anti-template check), large-text, mobile,
   offline caching of bundled path. Screenshot set: 8–12 captioned screenshots
   each making one argument.
7. Hardening: fresh-browser/phone live-link test, API-down test, slow-network
   test; fix only breakage. Record backup one-take video as soon as core works
   (don't wait for polish).

**Phase 4 — freeze + submit, Sat 19 – Sun 20 Dec**
8. **Feature freeze Sat 19 Dec morning.** No new features after; thresholds
   frozen (tuning after calibration invalidates the honesty pitch).
9. Final video (script below), Devpost description, README. Submit **early
   Sun 20 Dec**, verify logged-out, keep evening as buffer. Deadline 22:00.

## Demo video script shape (3:30–4:00, app-first)

- **0:00–0:10** App already on screen, town loaded. One sentence: user +
  problem + twist. ("Everyone checks the weather on the coldest day. The
  danger peaks five days later — so we built a town you can freeze, rewind
  and fix.")
- **0:10–0:30** The twist made visible: timeline past the thaw, risk still
  rising; UKHSA 2,788 figure with CI, labelled population-level.
- **0:30–2:30** One uninterrupted journey: live postcode (badged LIVE,
  timestamp) → play → A/B decision change → Day Five peak → printable calendar.
  Then 20 seconds of calibration mode: "Same town, December 2022 — here's
  where the model was wrong."
- **2:30–3:30** How it works in plain English: three systems, provenance
  labels, honest limits ("not a forecast for a person; a planning sandbox"),
  tests/evidence numbers.
- **Final 30s** Exact AI disclosure (below) + what's next. Script in Riyansh's
  words, read aloud, timed; AI tightens only. Upload early, check logged-out.

## Framing Devin/AI use — honest, and a strength

The criteria ask explicitly what was made vs what tools did; winners disclose
fully and specifically (RESEARCH-2.md). Draft for the description, to be
edited by Riyansh into his own words:

> "I designed the product, the simulation model and its assumptions, the data
> choices, and the demo. I built it with Devin (AI coding agent) working from
> briefs I wrote: Devin wrote most of the implementation code and tests; I
> reviewed every change, set the acceptance tests, verified the data sources
> live, and decided what to cut. The risk engine is deterministic code — no AI
> model decides anything in the product; every number on screen is labelled
> LIVE, OFFICIAL, MODELLED or SAMPLE with its source. What I learned: [his
> words]."

Turn it into the pitch: unlimited build capacity spent on *evidence*
(backtest, tests, provenance), not feature count — say that sentence in the
video. Keep a briefs/decisions log in the repo (docs/ or README) so the claim
is checkable; a script/test that refuses to publish numbers not matching test
output is the HOUND move worth copying.

## Cut list (in order, if evenings run short)

1. Live EA/OSM for arbitrary postcodes → demo town only, or drop.
2. Census vulnerability beyond demo towns → pre-baked archetypes, labelled.
3. Ambulance detail → single demand curve.
4. Calendar polish → plain, correct, one page.
5. Second historical event (2018) → Dec 2022 alone carries calibration.
6. Carbon/TfL panels, Met Office RSS → static signposting instead.

**Never cut:** A/B rewind moment; Day Five peak after thaw; assumptions/
honesty panel; bundled offline demo path; provenance labels; AI disclosure.
**Never build:** auth, community board, SOS button, chatbot headline, fake
dispatch dashboard, safe-route on invented ice data.

## Risks and mitigations

- **Scope creep via unlimited Devin** → four-system cap above; freeze 19 Dec;
  Riyansh reviews every chunk; if a chunk isn't reviewable in an evening it's
  too big — split it.
- **Sim read as fake science** → assumptions panel, calibration error shown,
  "planning sandbox, not a prediction" on screen; Sachin-proofing.
- **Live link broken at judging** → bundled path default-safe, API-down tested,
  no login, warm the deploy, submit early.
- **Coursework collision** → 11 + 18 Dec protected; Phase 3 is polish-only;
  Care Circle Simulator (IDEAS-2.md #3) is the fallback if evenings collapse —
  it reuses the calendar/escalation work either way.
- **Sensitivity** → no real vulnerable-person locations, no individual health
  prediction, escalation routes to real help (999/111/105, council, StreetLink).

## Decision needed from Riyansh

Adopt **Day Five: The Town That Freezes** (evolves Cold Snap Helper, scaffold
reused, nothing deleted), fall back to **Care Circle Simulator**, or keep
**Day Five reframe** (round 1, small build)? Plus deploy host go-ahead for the
live link (Vercel import offered 7 Dec; Render config in repo). Build starts
on his word — Phase 1 chunk 1 brief is ready to fire.
