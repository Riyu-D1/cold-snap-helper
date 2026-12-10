# Ideas round 2 — big builds for unlimited Devin (10 Dec 2026)

Premise, from RESEARCH-2.md: unlimited Devin removes *typing* as the
bottleneck. It does not remove Riyansh's review time, demo reliability, or the
judges' attention. Winners in the AI-tools era are one named user + one journey
with verified depth underneath; breadth is copyable in one prompt and scores
nothing. So every concept here follows one rule:

> **Complexity must be something you can point at, drag, replay, or break on
> screen in 10 seconds.**

Invisible ML, a 40-endpoint backend, or an architecture diagram scores
nothing. A town freezing in fast-forward while you change one decision and
watch Day Five arrive — that scores.

Anchors (verified, see RESEARCH-2.md): UKHSA cold risk peaks 4–6 days after
exposure (2,788 deaths winter 2024–25, corrected figure); Open-Meteo forecast
+ ensemble + ERA5 archive (Dec 2022 and Beast from the East 2018 verified);
UKHSA cold-health alerts live (Yellow NE/NW/Yorks & Humber today); UKPN live
power-cut faults keyless (London/SE/East); EA flood warnings + river levels;
Met Office warnings RSS (proxy needed, empty today); warm spaces GeoJSON
(9,039, bundle it); postcodes.io IMD + LSOA. Baseline for comparison: Cold
Snap Helper as-is 12/15, Day Five reframe (round 1) 15/15 as a *small* build.

---

## 1. DAY FIVE: THE TOWN THAT FREEZES — playable digital twin

**Pitch:** Enter a postcode and watch 2,000 simulated households, gritters,
ambulances and shelter beds live through the next 14 days of real forecast
weather — then rewind, change one decision, and see who is still in trouble on
Day Five, after everyone else has stopped worrying.

**Named user:** the person deciding *when* to spend scarce check-in, gritting
and shelter capacity — a council winter-duty officer / community resilience
lead; the demo opens on one street and one older resident so it stays human.

**Why it beats the field:** competitors ship static answers to "what's the
weather?" This is a *counterfactual machine*: "What if check-ins stop at the
thaw?" Nobody else in a teen field will ship an agent-based simulation seeded
with live forecast data, calibrated on a real historical freeze, with A/B
replay. The Day Five lag is the climax of the demo, not a footnote. Sachin:
assumptions panel, seeded randomness, calibration error shown. Subash: named
user, one-sentence pitch. Student judges: game-like, visual, fun twist —
their own criteria bless exactly this. Their own project Quanta AI used
historical backtesting; this speaks that language.

**Scores: Creativity 5 / Works 3.5 / Explain 4.5 = 13** (Works protected by
demo insurance below; without it, this loses to a checklist).

**4-minute demo:** 0:00 app already on screen — "Cold doesn't kill on the
coldest day. UKHSA says risk peaks five days later. So we built a town you can
freeze." Postcode in; town loads, household dots coloured by vulnerability,
14-day forecast strip, UKHSA/Met Office badges fused in. ~1:30 press play at
60×: ice on ungritted side streets, indoor temps decay in poorly insulated
homes, shelter beds fill; drag the budget slider, split-screen A/B towns
diverge. ~3:00 the thaw — alerts clear, everyone relaxes, timeline keeps
going; Day Five check-in demand peaks *after* the freeze. Toggle "stop
check-ins at thaw", watch unvisited households accumulate. End: printable Day
Five fridge calendar generated from this run.

**Data:** postcodes.io (+IMD/LSOA), Open-Meteo forecast/ensemble/archive,
UKHSA alerts, Met Office RSS (proxy), EA flood/river (thaw layer), UKPN faults
(live incident layer, coverage labelled), warm spaces (bundled), census age
(bundled, demo towns). OSM geometry pre-bundled for demo towns only — Overpass
failed live on 10 Dec, never a runtime dependency.

**Build (Devin chunks):** by 14 Dec simulation engine as pure tested code
(household agents, thermal decay, ice/grit state, shelter/ambulance queues,
Day Five lag kernel), one precomputed town, play/pause/scrub, A/B fork.
15–16 Dec live postcode fusion with cached fallbacks + Dec 2022 calibration
mode. 17–18 Dec decision levers, assumptions/honesty panel, printable
calendar, accessibility. 19 Dec freeze.

**Risks:** sim looks fake → label every parameter source-or-assumption, show
calibration vs Dec 2022, never claim individual prediction. Live data fails
on camera → bundled town + weather snapshot, deterministic seed, client-side
sim; live mode badged with fetch timestamp. Scope creep → hard cap:
households, gritters, ambulances, shelter; everything else on a greyed
"not modelled" list (which itself signals honesty).

## 2. REPLAY — backtested risk nowcast that proves itself

**Pitch:** We rebuilt the Beast from the East (2018) and December 2022
hour-by-hour using only data available at the time, scored our risk engine
against what actually happened, published where it was wrong — then pointed
the same engine at your postcode today.

**Named user:** a resilience/duty officer burned by over- and under-warning who
needs to know how much to trust an alert.

**Why it beats the field:** everyone else asserts "AI predicts risk". This
shows its working *and its errors* — "Don't trust us. Watch us be tested."
A leak-free backtest (forecast-available-at-the-time inputs, frozen
thresholds, confusion matrix) is genuinely hard to fake and credit-expensive
to copy. Wins Sachin and Subash outright; slightly less spectacle for student
judges than Concept 1.

**Scores: 4.5 / 4 / 4.5 = 13.**

**Demo:** 0:30 timeline scrubber, 26 Feb 2018, "you don't know what's
coming", risk dial climbs from fused signals. 1:30 fast-forward; alert times
vs documented impacts on a scorecard — lead time, false alarms, misses in red,
not hidden. 3:00 Dec 2022, then today/your postcode: same dial, same
thresholds, ensemble uncertainty band ("31/39 members below 0°C"), Day Five
tail. "Same engine. No retuning between then and now."

**Data:** Open-Meteo archive (be explicit: ERA5 reanalysis ≠ true forecast —
that distinction *is* the honesty point), Met Office event summaries for
impact windows, UKHSA lag model, EA levels, postcodes.io.

**Build:** by 14 Dec transparent risk engine (weighted model; ML only if
feature contributions stay explainable) + backtest harness with time-travel
discipline (automated test: engine at time *t* cannot read data after *t*) +
scorecard UI. 15–16 Dec second event + threshold sensitivity explorer (drag
threshold → false alarms vs misses live). 17–18 Dec live fusion + uncertainty
+ methods page. 19 Dec freeze thresholds — tuning after this invalidates the
pitch.

**Risks:** look-ahead leakage (test + on-screen limits); "ML" overclaim (call
it a statistical model, show contributions); fuzzy ground truth (score against
alert/impact windows, never invented casualty numbers).

## 3. THE CARE CIRCLE SIMULATOR — build a check-in plan, then break it

**Pitch:** Design a timed, multi-channel check-in and escalation plan for one
named person — then simulate missed calls, a dead phone battery and a Day Five
deterioration 1,000 times to find where your plan silently fails.

**Named user:** an adult daughter 200 miles from her dad, plus two neighbours.

**Why it beats the field:** checklist generators produce a list; this produces
a *system and stress-tests it* — Monte-Carlo over human failure (neighbour on
holiday, phone uncharged, "I'm fine" masking decline), reliability histogram,
failure modes ranked, printable fridge calendar, offline-first. Warmest human
story, most reliable build, best Explain score. Risk: resembling Cold Snap
Helper if framed around the checklist — lead with simulation/reliability; the
calendar is the *output*, not the product.

**Scores: 4.5 / 4.5 / 5 = 14** — highest floor, lower ceiling than Concept 1.

**Demo:** 0:30 build the circle, real forecast sets risk windows, check-ins
auto-timed to coldest hours + Day Five. 1:30 "Simulate this freeze 1,000
times" → catches a problem within 4 hours in 87% of runs; one run plays out.
3:00 fix the weakest link, re-run, reliability jumps; print calendar +
large-print script; airplane-mode toggle on camera.

**Data:** Open-Meteo, postcodes.io, UKHSA lag/alerts, Met Office RSS. No real
messaging — simulated channels, labelled (real SMS needs provider + safeguarding).

**Build:** by 14 Dec plan builder + escalation engine + seeded Monte-Carlo.
15–16 Dec failure-mode library + reliability analytics + scripts/calendar.
17–18 Dec offline PWA, accessibility, optional voice rehearsal. 19 Dec freeze.

**Risks:** false reassurance (reliability is about the *plan*, never a health
prediction; "not a medical device"); privacy (all local, no account).

## 4. YOUR STREET, HOUR BY HOUR — hyperlocal home physics

**Pitch:** Pick your postcode and home type, cut the heating or the power, and
watch indoor temperature, pipe-freeze risk and pavement ice evolve hour by
hour through the real forecast — including the burst-pipe spike on thaw day.

**Named user:** an adult child checking whether Mum's poorly insulated flat
stays above 18°C, and when pipes are at risk.

**Why it beats the field:** checklists say "lag your pipes"; this shows *your*
pipes crossing the line at 03:40 Thursday. Visible physics: thermal decay per
archetype (Victorian terrace, 1960s flat, new-build), wind heat loss, solar
gain, freeze–thaw pipe model. Most explainable big build here.

**Scores: 4 / 4.5 / 5 = 13.5.**

**Demo:** 0:30 postcode + "2-bed flat, poor insulation, heating off 22:00" —
indoor curve dives through the 18°C UKHSA line while it's still 3°C outside
(the mild-days-harm insight, visualised). 1:30 sliders; three archetypes race;
pipe gauge spikes at thaw, not coldest point. 3:00 street shade/ice heatmap;
one-page "tonight plan" with exact times.

**Build:** by 14 Dec thermal model + archetypes + sliders (assumptions stated,
bands not lines). 15–16 Dec pipe model + ice persistence + street view
(bundled geometry). 17–18 Dec timed plan export + Day Five tail + offline.
**Risks:** false precision; OSM gaps (fallback street); medical overreach
(temperature guidance only, sourced).

## 5. THE SWEP CLOCK — outreach decision support

**Pitch:** For a rough-sleeping outreach team, a live countdown to SWEP
trigger conditions — feels-like, rain, wind, ice, not just 0°C — with capacity
what-if and visit-priority sequencing from pins the team itself enters.
(London trigger ≤0°C forecast; Enhanced SWEP trial on Cold-Health Alerts above
freezing; elsewhere usually 3+ nights ≤0°C, flexed — label variation.)

**Named user:** outreach coordinator at 16:00 deciding whether to open beds.
**Scores: 4 / 3.5 / 4 = 11.5.** Only concept aimed at responders with a real
current policy hook; sensitivity demands care: no real locations ever, demo
pins fictional and labelled, "decision support, not a SWEP declaration" —
saying so in the video earns respect. Build: trigger engine + ensemble
uncertainty + capacity model by 14 Dec; pins/priority/run-sheet 15–16 Dec.

## 6. CASCADE — interdependency failure graph

**Pitch:** cold → power demand → outage → heating loss → burst pipes → flood →
closures → ambulance delays; spend a limited budget, watch failures propagate
or stop. **Scores: 5 / 3 / 3.5 = 11.5.** Highest creativity ceiling, highest
explanation burden, arbitrary-rules = fake-science risk (every edge labelled
source-or-assumption). Abstract cousin of Concept 1 — don't build both.

## 7. THE 6AM CALL — voice-first check-in

**Pitch:** large-print, voice-driven morning check-in whose questions adapt to
today's actual cold risk and Day Five timing; offline; plain-English family
summary. Opposite of the crowded text chatbot. **Scores: 4 / 3.5 / 4.5 = 12.**
Web Speech API is keyless but flaky — demo tap-first, voice as enhancement;
never show a chat box, show the risk engine changing the questions.

---

## Ranked top 3 and the pick

| Rank | Concept | Scores | Role |
|---|---|---|---|
| **1** | **Day Five: The Town That Freezes** (+ Replay calibration slice) | 5 / 3.5→4 insured / 4.5 | Highest ceiling: game + simulation + real-data fusion + Day Five insight in one demo |
| 2 | Care Circle Simulator | 4.5 / 4.5 / 5 | Highest floor: warmest story, most reliable; pick if evenings collapse |
| 3 | Replay backtested nowcast | 4.5 / 4 / 4.5 | Credibility play; best as Concept 1's proof layer, viable standalone |

**The pick: Concept 1 with a slice of Concept 2 embedded** — a "Calibrated
on December 2022" mode driving the same town with archived weather, assumptions
and error shown. Spectacle for the 8 student organisers, named user + one
sentence for Subash, data honesty for Sachin, backtesting in the panel's own
building language (Quanta AI). It **evolves** Cold Snap Helper/Day Five rather
than abandoning them: postcode engine, risk logic, severe-sample mode and
printable calendar all carry over; the town simulation and live fusion are the
new depth. Nothing is deleted; Riyansh decides before any pivot.

> *"Everyone checks the weather on the coldest day. The danger peaks five days
> later. We built a town you can freeze, rewind and fix — so you can see Day
> Five coming."*

That sentence is the submission. Everything else is evidence.

**Never cut:** A/B rewind-and-change-one-decision; Day Five peak after the
thaw; assumptions/honesty panel; bundled offline demo path. **Cut first if
short:** live EA/OSM for arbitrary postcodes (demo town only), census
vulnerability beyond demo towns, ambulance detail (→ one demand curve),
calendar polish, second historical event (2018).
