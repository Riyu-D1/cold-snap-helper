# Day Five: The Street That Freezes

> **Build a check-in plan for one older resident on one street, freeze that
> street 1,000 times, and see whether the plan still finds her on Day Five —
> after the ice has melted and everyone else has stopped checking.**

> **“The ice melts on Tuesday. She still needs someone to knock on Friday.”**

Hackstead: Winterfest entry (theme: Winter Emergency Services), solo build.
**Submit by Sunday 20 December 2026, 22:00 London.**
Judging, unweighted: **Creativity · Does it work? · How well you explain it.**

---

## ▶ START HERE (Devin)

This repository currently contains **the idea and the build briefs only — no
application code yet.** That is deliberate: the code gets built chunk by chunk
from the briefs, reviewed between chunks.

1. Read [`docs/DECISION.md`](docs/DECISION.md) — the chosen idea, scope,
   data decisions, fallback trigger, demo script, submission draft.
2. Read [`docs/IDEA.md`](docs/IDEA.md) — the full product spec: journey,
   simulation model, parameters, data endpoints, honesty rules.
3. Open [`docs/DEVIN-BRIEFS.md`](docs/DEVIN-BRIEFS.md) and start with
   **Chunk 1** (the deterministic Monte Carlo engine). Paste the Master
   Preamble plus Chunk 1 into the session. One chunk per session/PR; do not
   run ahead into later chunks.

If anything in the briefs conflicts with `docs/DECISION.md`, DECISION.md wins.

---

## What it does

The first screen is a bundled, fictional street of **48 households** that
loads instantly — offline, no postcode, no account, no setup. One older
resident is highlighted. You are the person responsible for making sure she
is checked on: an adult child, a neighbour, a street coordinator.

The single journey:

1. **Meet the resident and street.**
2. **Build the plan** — check-in timing/channels, who escalates and after what
   delay, how much visit capacity exists.
3. **Freeze it 1,000 times.** A seeded Monte Carlo simulation introduces
   missed replies, unavailable neighbours, dead phone batteries, delayed
   deterioration, and limited visit capacity.
4. **Change one decision.** Compare *“stop checking at the thaw”* with
   *“continue to Day Five”* using paired random seeds, so the comparison is
   fair — only the policy changes, nothing is re-rolled.
5. **See the result in plain English** — how often a problem is found within
   4, 12, and 24 hours; how often someone is still unvisited on Day Five;
   which link in the plan fails most often. Then fix the weakest link and
   re-run.
6. **Print the artefact** — a one-page Day Five fridge calendar and escalation
   ladder generated from the chosen plan.

Optional UK postcode mode replaces the bundled weather with a live forecast,
adds the official UKHSA cold-health alert where applicable, and finds nearby
warm spaces. A December 2022 mode replays historical weather through the same
plan — labelled a **weather replay**, never “calibration”, because there is
no household-level ground truth to calibrate against.

The model reports **“needs a visit”** and **“still unvisited.”** It never
predicts illness, death, or what will happen to a real person. This is a
planning stress test, not a prediction.

## Why Day Five?

Forecasts focus attention on the coldest day, and check-ins stop when the ice
melts. But cold-related risk peaks **days later**: UKHSA’s corrected winter
2024–25 figure is **2,788 cold-associated deaths (95% CI 2,149–3,438)**, and
circulatory risk peaks roughly **4–6 days after exposure**. “Day Five” is the
plain-English label for that lag. The product exists to make that lag visible
and to test whether a real check-in plan survives it.

That figure is population-level context only — never a prediction for a
postcode or a person. Every number in the product is labelled **LIVE**,
**OFFICIAL**, **MODELLED**, or **SAMPLE**, with its source.

## How it works

- **Deterministic, seeded simulation in the browser.** Same plan + same seed
  = identical results, so the demo can be rehearsed and the A/B comparison is
  paired and fair. No `Math.random()` in simulation code.
- **48 households, 1,000 runs.** Cold exposure accumulates from weather and
  household traits; need-for-visit hazard follows a lag kernel peaking at
  days 4–6; check-ins fail stochastically; escalation and a capacity-limited
  visit queue decide who gets found and when.
- **Every parameter is labelled** `source` (with a checkable citation) or
  `assumption` (with a one-line justification). No magic numbers, no invented
  statistics. See `docs/IDEA.md` for the model spec; the build mirrors it in
  `docs/ASSUMPTIONS.md`.
- **Data sources** (all free; details and fallbacks in `docs/IDEA.md`):
  postcodes.io and Open-Meteo fetched **directly from the browser** (a shared
  server IP hits Open-Meteo’s rate limit — never proxy weather); UKHSA
  cold-health alerts parsed from the dashboard page JSON (the documented API
  metric returns empty); warm spaces bundled/pruned, never fetched whole on
  demo load. The bundled offline street is the judging path; live data is an
  enhancement that must fail independently and honestly.
- **Stack:** plain HTML/CSS/JS, no framework, no build step, Canvas 2D for
  the street. Deployment target: Vercel static as the submitted link (no
  cold start on the judge’s first click), Render as mirror/optional proxy.

## Build plan to 20 December

| Date | Milestone |
|---|---|
| Fri 11 Dec | No build review (school hand-in). Chunk 1 may run in Devin. |
| Sat 12 – Mon 14 Dec | Simulation engine → street UI, plan builder, A/B, printable calendar. **Working offline core by Monday evening.** |
| Tue 15 Dec | Live postcode weather / UKHSA alert / warm spaces layer — optional, independently failing. |
| Wed 16 Dec | December 2022 replay, weakest-link loop, honesty panel. |
| Thu 17 Dec | Accessibility, mobile, design, hardening, deploy preparation. |
| Fri 18 Dec | Light only (school deadline). Merge only if clean. |
| Sat 19 Dec | **Feature freeze** in the morning. Demo video + submission. |
| Sun 20 Dec | Submit early. Deadline **22:00 London**; evening is buffer. |

Chunk-by-chunk briefs with acceptance tests: [`docs/DEVIN-BRIEFS.md`](docs/DEVIN-BRIEFS.md).

### Fallback trigger — non-negotiable

By **21:00 on Monday 14 December**, it must be possible to record one
uninterrupted phone-sized journey from the bundled offline path — street and
resident visible, plan built, simulation run, A/B shown, calendar produced —
and explain the whole product aloud in 60 seconds without saying “agents”,
“calibration”, or “data fusion”.

If any step fails, the street renderer is removed immediately and the
**Care Circle Simulator core** ships instead, reusing the same Monte Carlo
engine, escalation logic, failure modes, and calendar. No spending 15–16
December rescuing visuals.

## Submission requirements

- 3–5 minute demo video (app on screen in the first 10 seconds; outline in
  `docs/DECISION.md`), captions on.
- Link to this public repository.
- Working live app link — no login, bundled street first, SAMPLE data
  labelled whenever used.
- Description: what it does, what was used, what was learned — including the
  AI disclosure below, rewritten in Riyansh’s own words with verified numbers
  only.

## AI disclosure

This project is designed, directed, and reviewed by Riyansh Diwan (solo
entry). Research and planning were done with Muse; the implementation is
built with Devin, an AI coding agent, working chunk by chunk from the briefs
in this repo, with acceptance tests set in advance and every chunk reviewed
before merging. No AI model decides anything in the product itself: the
simulation is deterministic code, and every model parameter is labelled
source-or-assumption. The final submission description will state plainly
what the tools wrote and what Riyansh designed, changed, or rejected.

## Repository contents

| Path | What it is |
|---|---|
| `README.md` | This file — start here. |
| `docs/DECISION.md` | Decision record: chosen idea, scope, scores, data decisions, fallback, demo script, submission draft. |
| `docs/IDEA.md` | Full idea spec: journey, simulation model, parameters, endpoints, honesty rules. |
| `docs/DEVIN-BRIEFS.md` | Paste-ready build briefs, chunks 1–7 plus Care Circle fallback. |
| *(to come)* | Application code, built by Devin from the briefs, chunk by chunk. |

> Note on the repo name: this repository was previously the “Cold Snap
> Helper” scaffold. That code has been removed so the build starts clean from
> the Day Five briefs; the research that led here is summarised in
> `docs/DECISION.md`.
