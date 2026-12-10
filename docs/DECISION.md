# Decision — Day Five: The Street That Freezes

**Decision date:** 10 December 2026  
**Status:** chosen. This supersedes the round-2 recommendation to build the full
2,000-household town/council simulator. The existing Cold Snap Helper scaffold
is reused, not deleted.

## The chosen idea, in one sentence

> **Build a check-in plan for one older resident on one street, freeze that
> street 1,000 times, and see whether the plan still finds her on Day Five —
> after the ice has melted and everyone else has stopped checking.**

The line for the demo and submission is:

> **“The ice melts on Tuesday. She still needs someone to knock on Friday.”**

## What the product is

The first screen is a bundled, fictional street of 48 households. One older
resident is highlighted. The user is the person responsible for making sure she
is checked on — an adult child, neighbour, or street coordinator — not a
council duty officer allocating ambulances.

The single journey is:

1. **Meet the resident and street.** The street loads instantly, offline, with
   no postcode, account, or setup.
2. **Build the plan.** Choose check-in timing/channels, who escalates, and how
   much visit capacity exists.
3. **Freeze it 1,000 times.** A seeded Monte Carlo simulation introduces
   missed replies, unavailable neighbours, dead phone batteries, delayed
   deterioration, and limited visit capacity.
4. **Change one decision.** Compare “stop checking at the thaw” with “continue
   to Day Five” using paired random seeds, so the comparison is fair.
5. **See the result in plain English.** How often a problem is found within 4,
   12, and 24 hours; how often someone is still unvisited on Day Five; and
   which link in the plan fails most often.
6. **Print the artefact.** A one-page Day Five fridge calendar and escalation
   ladder generated from the chosen plan.

Optional UK postcode mode replaces the bundled weather with a live forecast,
adds the official UKHSA cold-health alert where applicable, and finds nearby
warm spaces. December 2022 is available as a clearly labelled **weather
replay**. It is not called calibration, because there is no household-level
ground truth against which individual deterioration or check-in effectiveness
could honestly be calibrated.

The model reports **“needs a visit”** and **“still unvisited.”** It never
predicts illness, death, or what will happen to a real person.

## Why this wins

### The field

Registration trackers showed roughly 132–142 sign-ups on 10 December, with no
public submissions visible. A realistic submitted field is about 25–40
projects. Most entrants can now generate a polished-looking app, but many are
constrained by free AI-builder credits. The median entry is therefore likely to
be a weather/checklist/chatbot/dashboard template with hardcoded or shallow
data. The strongest few may be a playable dispatch game, a personal
grandparent check-in product, a polished multi-feature dashboard, or a focused
real-data tool.

The full town simulator beats dashboards on creativity, but it is vulnerable
head-to-head:

- A genuinely fun dispatch game can match its creativity while being easier to
  explain.
- A warm personal check-in product has a clearer user and story.
- A focused real-data tool looks more credible than invented ambulance,
  shelter, and gritter systems.
- Half the judging panel is in marketing, HR, finance, or similarly
  non-technical roles; twelve systems in four minutes is too much explanation
  burden.
- “Council winter-duty officer” is not a credible user for an unvalidated
  teenager-built allocation simulator.
- Calling December 2022 a calibration would be an overclaim: archived weather
  is real, but simulated household outcomes have no matching ground truth.

The Street keeps the Town’s memorable visual and counterfactual A/B moment,
but makes Care Circle the actual product. That gives the panel one person, one
decision, one artefact, and verified depth underneath — the recurring winner
pattern found in round 2.

### Scores

These are expected scores at competent execution, not brochure ceilings.

| Concept | Creativity | Does it work? | Explain it | Total |
|---|---:|---:|---:|---:|
| **Day Five: The Street That Freezes** | **4.8** | **4.3** | **4.7** | **13.8** |
| Pure Care Circle Simulator | 4.5 | 4.5 | 5.0 | 14.0 |
| Town That Freezes as originally planned | 4.8 | 3.2 | 3.4 | 11.4 |
| Strong playable dispatch/gritter game | 4.8 | 4.3 | 4.3 | 13.4 |
| Strong personal grandparent check-in product | 4.2 | 4.5 | 4.9 | 13.6 |
| Polished all-in-one dashboard | 2.8 | 4.6 | 4.2 | 11.6 |
| Focused real-data niche tool | 4.0 | 4.4 | 4.4 | 12.8 |

Pure Care Circle has the highest floor. The Street is chosen because winning
requires being remembered as well as scoring safely: it retains almost all of
Care Circle’s reliability and explanation strength while adding the visual
simulation and A/B divergence that can separate it from another warm check-in
product. It also uses Riyansh’s Devin capacity on visible depth — Monte Carlo
stress-testing, paired counterfactuals, provenance, replay, and tests — rather
than feature breadth.

## Scope: build this, not the town

### In scope

- One bundled fictional street: 48 households, one highlighted resident.
- Plan builder: check-in schedule/channels, escalation order, visit capacity.
- Two primary decision levers:
  1. stop check-ins at the thaw versus continue to Day Five;
  2. available visit capacity.
- 1,000 seeded Monte Carlo runs with paired A/B random numbers.
- One representative street animation plus aggregate reliability charts.
- Failure-mode ranking and one “fix the weakest link” re-run.
- Printable one-page fridge calendar/escalation ladder.
- Optional live UK postcode weather, UKHSA alert, and warm-space lookup.
- December 2022 historical-weather replay with assumptions and limitations.
- Existing postcode checker/checklist/print logic retained below or integrated
  where it genuinely helps.

### Explicitly out of scope

- 2,000-household town as the headline product.
- Gritters, ambulance dispatch, shelter queues, council resource allocation.
- Census-driven claims about a real street.
- Chatbot, SOS theatre, community board, accounts, or stored personal data.
- Real messaging to vulnerable people.
- Individual health or mortality prediction.
- “Calibration” claims without ground truth.
- Runtime dependence on Overpass/OpenStreetMap geometry.
- Any feature that cannot be understood from the first screen or demo.

## Why it is buildable by the deadline

The technology is not the bottleneck. A local benchmark of 2,000 agents over
336 hourly ticks took roughly 21–31 ms in Node; the chosen 48-household street
and 1,000 event-based Monte Carlo runs are smaller still if implemented with
precomputation and aggregate outputs. Canvas 2D is sufficient. WebGL and a Web
Worker are unnecessary complexity.

The binding constraints are Riyansh’s review time, visual/product judgement,
and school deadlines. Therefore:

- **Fri 11 Dec:** no build review; Reverse Engineering hand-in. Chunk 1 may run
  in Devin, but Riyansh does not review it that day.
- **Sat 12–Mon 14 Dec:** simulation engine, street UI, A/B, basic calendar.
  Working offline core by Monday evening.
- **Tue 15 Dec:** live postcode/weather/alert/warm-space layer, all optional
  and independently failing.
- **Wed 16 Dec:** December 2022 replay, assumptions/honesty panel, weakest-link
  improvement loop.
- **Thu 17 Dec:** accessibility, mobile, design, hardening, deploy preparation.
- **Fri 18 Dec:** Biodiversity due; light merge/check only.
- **Sat 19 Dec:** feature freeze in the morning; video and submission.
- **Sun 20 Dec:** submit early; deadline 22:00 London. Keep the evening as
  buffer.

Exact paste-ready Devin briefs are in
[`DEVIN-BRIEFS.md`](DEVIN-BRIEFS.md).

## Fallback trigger — non-negotiable

By **21:00 on Monday 14 December**, Riyansh must be able to record one
uninterrupted phone-sized journey from the bundled offline path:

1. Street and resident visible immediately.
2. Build or load a check-in plan.
3. Run the simulation.
4. Show stop-at-thaw versus continue-to-Day-Five.
5. Produce the printable calendar.
6. Explain the whole product aloud in 60 seconds without saying “agents,”
   “calibration,” or “data fusion.”

If any step fails, remove the street renderer immediately and ship the **Care
Circle Simulator core** using the same Monte Carlo engine, escalation logic,
failure modes, and calendar. Do not spend 15–16 December rescuing visuals.

Secondary trigger: if live data is not cleanly merged by Wednesday 16 December,
ship bundled street + live postcode weather only. Live layers must never
endanger the offline core.

## Data decisions verified on 10 December

The bundled path is the judging path. Live data is an enhancement, badged with
source and fetch time. Every number shown must be labelled **LIVE**,
**OFFICIAL**, **MODELLED**, or **SAMPLE**.

| Source | Exact route | Decision |
|---|---|---|
| Open-Meteo forecast | `GET https://api.open-meteo.com/v1/forecast?latitude=…&longitude=…&hourly=temperature_2m,apparent_temperature,precipitation,snowfall,wind_speed_10m&daily=temperature_2m_min,temperature_2m_max&forecast_days=16&timezone=Europe/London` | Fetch **directly from the judge’s browser**. A shared server IP hit the daily limit during research; do not proxy weather through Render/Vercel. Cache per postcode; on HTTP 429 show cached or SAMPLE data, never a dead end. |
| Open-Meteo ensemble | `GET https://ensemble-api.open-meteo.com/v1/ensemble?latitude=…&longitude=…&hourly=temperature_2m&models=icon_seamless&forecast_days=14&timezone=Europe/London` | Optional freeze-probability context only. It returned 39 member series and is cost-weighted; fetch once, reduce immediately, cache hard. First live feature to cut. |
| Open-Meteo archive | `GET https://archive-api.open-meteo.com/v1/archive?latitude=…&longitude=…&start_date=2022-12-05&end_date=2022-12-20&daily=temperature_2m_min,temperature_2m_mean,precipitation_sum&timezone=Europe/London` | Bundle the December 2022 extract in the repo. Label ERA5 reanalysis: reconstructed weather, not the forecast available at the time. |
| postcodes.io | `GET https://api.postcodes.io/postcodes/EN48TN` | Browser-direct. Returns coordinates, district, region/country, LSOA/MSOA, and IMD rank. **Do not compare raw IMD ranks across UK nations**; normalise within nation or use England-only with a label. Branch on `country` before UKHSA mapping. |
| UKHSA cold-health alerts | `GET https://ukhsa-dashboard.data.gov.uk/weather-health-alerts/cold` and parse embedded JSON | The documented `cold-alert_headline_matrixNumber` API metric returns empty and must not be used. The page contains a stale all-Green dataset from August and a current dataset; parser must select the block with maximum `refresh_date`, assert nine regions, and be fixture-tested. Cache/proxy this 316 KB page if possible; degrade to last-known plus official link. England only. |
| UKPN live faults | `GET https://ukpowernetworks.opendatasoft.com/api/explore/v2.1/catalog/datasets/ukpn-live-faults/records?limit=100&where=distance(geopoint, geom'POINT(lon lat)', 5km)` | Optional incident panel only. Filter restored/planned records; never headline customer counts. London/South East/East only; elsewhere say coverage is unavailable and signpost 105. |
| EA flood warnings | `GET https://environment.data.gov.uk/flood-monitoring/id/floods?lat=…&long=…&dist=10` | Optional thaw-context panel. England only, slow beta service; fire-and-forget with timeout and labelled empty state. River-level stage scale is cut unless everything else is done. |
| Warm spaces | `https://warm.open-innovations.org/data/places.geojson` | Do not fetch the full 5.31 MB file on demo load. Bundle a pruned extract or lazy-load it only for live postcode mode. Attribute Open Innovations/Warm Welcome and say “check before travelling.” Display hours as text; do not base logic on messy opening-hours fields. |

### Model honesty

- UKHSA’s corrected winter 2024–25 figure is **2,788 cold-associated deaths
  (95% CI 2,149–3,438)**. It is population-level context, never a prediction
  for a postcode or person.
- Circulatory risk peaks roughly **4–6 days after exposure**; “Day Five” is a
  fair plain-English label for that lag, not a universal law for every outcome.
- Every parameter must be labelled **source** or **assumption**. Exact lag
  weights, failure probabilities, and household traits are assumptions unless a
  checkable source is cited.
- The A/B result is partly built into the assumptions. Frame it honestly as a
  planning stress test that makes the lag visible, not proof of what will
  happen.
- December 2022 is a weather replay. The households and failures remain
  modelled scenarios.

## Deployment recommendation

**Vercel static as the submitted link; Render as mirror and optional proxy.**

The simulation and bundled journey are client-side, so Vercel’s CDN avoids the
judge-facing cold start that Render’s free tier can produce after inactivity.
Open-Meteo and postcodes.io are called browser-direct, avoiding shared-IP rate
limits. Render can host the existing FastAPI checker and an optional UKHSA
cache/proxy, but every proxy-backed panel must degrade to a labelled
unavailable state if Render is asleep or down.

Do not first deploy on freeze weekend. Deploy a preview once the offline core
works, production by Thursday 17 December, and verify logged-out on a phone.
Nothing has been deployed as part of this decision.

## Rules check before building

Devpost is the source used for the theme, judges, criteria, and deadline:
<https://hackstead.devpost.com/>. During round-3 research, Hackstead’s own site
was found to contain contradictory material about theme, prizes, and
eligibility: <https://hackstead.org/winterfest/>. That looks stale or sloppy,
but Riyansh should verify the current Devpost rules/eligibility before the
weekend build. This decision assumes the Devpost listing governs.

## Four-minute demo script outline

- **0:00–0:10 — app already on screen.** “Everyone stops checking when the ice
  melts. The danger peaks five days later. I built a street you can freeze
  1,000 times to test whether a check-in plan still finds her on Day Five.”
- **0:10–0:35 — the twist.** Show the timeline passing the thaw while need
  remains. Give the corrected UKHSA figure with uncertainty and label it
  population-level context.
- **0:35–1:20 — build the plan.** Highlight the resident, choose check-ins and
  escalation, set visit capacity. Keep it to a few clicks.
- **1:20–2:20 — freeze it.** Run 1,000 simulations. Show the representative
  street, reliability histogram, and failure-mode ranking.
- **2:20–3:00 — change one decision.** A/B stop-at-thaw versus continue to Day
  Five. State the delta in plain English: problems found later and people
  still unvisited.
- **3:00–3:25 — artefact and evidence.** Print/preview the fridge calendar.
  Flash December 2022 replay and assumptions panel: historical weather,
  modelled households, no individual prediction.
- **3:25–4:00 — disclosure and close.** Explain Devin/Muse use honestly,
  what Riyansh designed/reviewed/decided, one thing learned, and invite judges
  to try the bundled street or their UK postcode.

Record a rough backup take as soon as the Monday core works. Captions on. The
bundled SAMPLE path must be labelled whenever it is used.

## Submission description draft

Riyansh must rewrite this in his own words and replace every placeholder with
verified facts from the finished build.

### Tagline

Freeze one street 1,000 times and see whether your check-in plan still finds
her on Day Five.

### Inspiration

[RIYANSH: 80–120 words. Use a true motivation if you have one; do not invent a
personal story. End with the insight: forecasts focus attention on the coldest
day, but cold-related risk can peak days later, after check-ins have stopped.]

### What it does

Day Five: The Street That Freezes lets you build a check-in and escalation plan
for one older resident, then stress-tests that plan through 1,000 simulated
cold snaps. Missed replies, unavailable neighbours, dead batteries, delayed
deterioration, and limited visit capacity can all break the plan. You can
compare stopping check-ins at the thaw with continuing to Day Five, see which
link fails most often, improve the plan, and print a one-page fridge calendar
with an escalation ladder to real help.

The bundled street works offline. Optional UK postcode mode uses live forecast
weather and official alert/context data where available. Every number is
labelled LIVE, OFFICIAL, MODELLED, or SAMPLE with its source. A December 2022
mode replays historical weather through the same plan; the households and
failures are explicitly modelled scenarios, not a prediction about a real
person.

### How I built it

The simulation is deterministic, seeded JavaScript running in the browser, so
the same plan and seed produce the same result and the demo can be rehearsed.
The existing FastAPI Cold Snap Helper scaffold provides the postcode checker
and optional proxy endpoints. Data sources include postcodes.io, Open-Meteo,
UKHSA cold-health alerts, and warm-space data, each with coverage limits
labelled in the product.

**AI disclosure:** I designed the product, simulation model, assumptions, data
choices, and demo. I built it with Devin, an AI coding agent, working from
briefs I wrote and reviewed chunk by chunk. Devin wrote most of the
implementation code and tests; I set acceptance tests, verified data sources,
reviewed the changes, and decided what to cut. I also used Muse for research
and planning. [RIYANSH: name one concrete thing you changed or rejected from
Devin’s work and one bug or wrong assumption you caught.] No AI model decides
anything in the product: the simulation is deterministic code, and every model
parameter is labelled source-or-assumption in the repository.

### Challenges

[RIYANSH: real challenges only — for example, making the Day Five lag visible
without overstating the science; paired A/B randomness; UKHSA’s empty API
metric and stale page dataset; demoing a freeze honestly in a mild week.]

### Accomplishments

[RIYANSH: verified numbers only — tests passing, simulation runs, offline
journey, data sources working, print artefact. Do not quote a number that has
not been checked against the final build.]

### What I learned

[RIYANSH: specific lesson, not generic “I learned a lot about AI.”]

### What’s next

Test the plan builder with real community/check-in groups, add official Met
Office warnings if access allows, and improve accessibility with user testing.
This is guidance and planning support only; always follow official warnings
and use 999 in an emergency.
