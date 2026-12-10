# Submission pack — Day Five: The Street That Freezes

This is a draft pack, not a submitted entry. Bracketed `[RIYANSH: ...]` placeholders are deliberate. Do not polish them away; replace them with true first-person facts before submitting.

## Submission checklist

| Item | Pass/fail | Evidence / action |
|---|---|---|
| Logged-out live link works | **FAIL — owner action pending** | Devin has not deployed and must not. Follow `docs/DEPLOY.md`, then verify in incognito. |
| Judge path under one minute | **PASS** | Automated browser-driven judge path completed in 1,542 ms with no console errors in `tools/ui-smoke.mjs`; this is technical evidence, not a substitute for rehearsing aloud. |
| SAMPLE labelling | **PASS** | Fixed provenance dock, badges, print provenance, screenshots, and tests. Bundled street/weather are labelled SAMPLE; outputs are MODELLED. |
| Public repo | **PASS** | `gh repo view` reported `PUBLIC` for <https://github.com/Riyu-D1/cold-snap-helper>. |
| Secret grep | **PASS** | High-confidence secret-pattern scan over tracked files found no matches on 10 Dec 2026. No secrets are required. |
| Licence | **PASS** | `LICENSE` added as MIT. Riyansh still owns the final licence decision. |
| Captioned screenshots | **PASS** | 11 captioned gallery screenshots indexed in `docs/SCREENSHOTS.md`. |
| Thumbnail showing street/Day Five moment | **PASS** | `docs/screenshots/12-devpost-thumbnail.jpg`, 1280×720. |
| Video recorded with captions | **FAIL — owner action pending** | Script below is ready. Record, caption, and check the first 10 seconds show the app. |
| Devpost placeholders replaced | **FAIL — owner action pending** | Bracketed placeholders are intentionally preserved below for Riyansh. |
| Final integrated PR link inserted in `docs/BRIEFS-LOG.md` | **FAIL — owner/Devin action pending at time of writing** | Insert the PR URL after the branch is pushed and the PR is opened. |

## Devpost description final draft

### Tagline

Freeze one street 1,000 times and see whether your check-in plan still finds her on Day Five.

### Inspiration

[RIYANSH: 80–120 words. Use a true motivation if you have one; do not invent a personal story. End with this insight: forecasts focus attention on the coldest day, but cold-related risk can peak days later, after check-ins have stopped.]

### What it does

Day Five: The Street That Freezes opens on one fictional street of 48 households. Mrs A is 82, lives alone, uses a walking frame, and is the person your plan is trying to protect.

You build a practical check-in plan: when to text, call or knock; who escalates; how long each step waits; and how many routine visits are available each day. The app then freezes the same street 1,000 times under each of two policies: stop checking when the ice melts, or keep checking to Day Five.

Because the simulation is seeded and paired, the comparison is fair. The weather, households and failure streams stay the same where possible; only the checking policy changes. The app shows how often need is found within 4, 12 and 24 hours, how often Mrs A is still unvisited on Day Five, and which part of the plan breaks most often. It then suggests one transparent weakest-link change, re-runs the same freeze, and shows the honest delta — even when the improvement is small.

The output is not just a dashboard. It generates a one-page A4 fridge calendar with blank spaces for the resident, main contact and neighbour, plus an escalation ladder to real help.

The bundled street works offline. Optional UK postcode mode uses live forecast weather fetched directly in the browser and adds labelled official context where available. A December 2022 mode replays reconstructed ERA5 weather through the same fictional households. Every important number is labelled LIVE, OFFICIAL, MODELLED or SAMPLE.

The app never predicts illness, death, ambulance demand, or what will happen to a real person. Its exact claim is: **“This is a planning stress test, not a prediction about any person or street.”**

### How I built it

The app is plain HTML, CSS and JavaScript ES modules — no framework, no build step, no login, and no backend dependency for the core journey. The street is rendered with Canvas 2D and mirrored in text for accessibility. A service worker caches the static app shell and bundled data so the core journey survives an offline reload.

The simulation is deterministic JavaScript running in the browser. Cold exposure accumulates from weather and household traits. Need for a visit emerges with a lag peaking around five days after cold weather. Missed replies, dead batteries, unavailable neighbours, delayed escalation and limited visit capacity can all break the plan. Parameters are labelled as sourced or assumed in `docs/ASSUMPTIONS.md`.

Live postcode mode uses postcodes.io for coordinates and Open-Meteo for forecast weather, fetched directly by the browser and never proxied through the app host. UKHSA cold-health alert context is optional and fails independently with an official link. Warm-space data is bundled and lazy-loaded only when live mode is used.

**AI disclosure:** I designed the product direction, constraints, acceptance tests and demo. Muse was used for research and planning. Devin, an AI coding agent, implemented the application, wrote and ran tests, fixed failures, and drafted documentation from my briefs. [RIYANSH: state exactly what you reviewed, changed, rejected, or caught. Do not claim you personally typed all code/tests.] No AI model decides anything inside the product: the simulation is deterministic transparent code, and every model parameter is labelled source-or-assumption in the repository.

### Challenges

[RIYANSH: choose the truest challenges and rewrite in your voice. Verified candidates: making the Day Five lag visible without overstating the science; keeping paired A/B randomness fair; handling Open-Meteo incomplete forecast days without inventing data; parsing UKHSA page data when the documented API metric is empty; making the replay honest without pretending there is household-level ground truth; fitting the fridge calendar on one A4 page.]

### Accomplishments

Verified facts from the final build you may use if they still match your final run:

- 39/39 Node tests pass with `node --test tests-js/`.
- Chrome mobile smoke test passes offline at a 360 px viewport with no horizontal scrolling and no external resources.
- The fridge calendar measures one A4 page in Chrome print-to-PDF.
- The offline app shell reloads through the service worker after first load.
- Keyboard focus reaches the plan controls and run button; large-text preference persists; reduced motion is respected.
- The throttled mobile smoke profile loaded the street in 913 ms in the recorded run.
- The claims audit passes: quoted sample and replay numbers match fresh 1,000-run simulations.
- 12/12 failure drills pass, including Open-Meteo 429, proxy down, invalid postcode, national coverage limits, missing warm-space data, and JavaScript module failure fallback.

[RIYANSH: delete any bullet you cannot reproduce, and add anything you personally verified after deployment.]

### What I learned

[RIYANSH: one specific lesson, not generic “I learned a lot about AI.” A strong honest answer could concern the difference between a plausible simulation and evidence, or why failure modes matter more than a single score.]

## Four-minute demo video script

Captions on. App on screen in the first 10 seconds. Use the bundled offline path unless the deployed live mode is demonstrably working.

### 0:00–0:10 — cold open, app already visible

“Everyone stops checking when the ice melts. The danger can peak days later. This is a street you can freeze 1,000 times to test whether a check-in plan still finds Mrs A on Day Five.”

On screen: mobile or desktop hero with the street and Mrs A visible.

### 0:10–0:35 — the twist

“The ice gets the attention. But cold-related risk lags behind it. UKHSA’s population-level estimate for England in winter 2024–25 is 2,788 cold-associated deaths, with uncertainty. That is context — not a prediction about a postcode or a person.”

On screen: honesty/context line or timeline. Say “population-level context” out loud.

### 0:35–1:15 — build the plan

“Mrs A is fictional. The street is bundled sample data, and it works offline. I choose morning and evening check-ins, what happens when there is no reply, and how many routine visits exist each day.”

On screen: plan controls. Make only a few clicks.

### 1:15–2:05 — freeze it

“Now the same street is frozen 1,000 times under each policy. Texts go unanswered, batteries die, neighbours are unavailable, escalation is delayed, and visit capacity runs out. The point is not a score. The point is what breaks.”

On screen: run simulation, representative street, state counts, failure ranking.

### 2:05–2:45 — the A/B line

“Here is the fair comparison: same street, same weather, same seed and failure streams. Only the checking policy changes. In the bundled sample run, stopping at the thaw leaves 40.4% of Mrs A’s need episodes still unvisited on Day Five; continuing checks leaves 6.7%. The ice melts on Tuesday. She still needs someone to knock on Friday.”

On screen: delta card. Do not improvise extra causal claims.

### 2:45–3:10 — fix the weakest link

“The app names the weakest link. Here it is missed replies. I apply one transparent change — the first text becomes a call — and re-run. The improvement is small, and the app shows that honestly instead of pretending one tweak solves everything.”

On screen: weakest-link delta.

### 3:10–3:30 — artefact and replay

“This is the artefact: a one-page fridge calendar with blanks for real names and an escalation ladder. The same plan can also be replayed through reconstructed December 2022 weather — historical weather, modelled households, not a claim about what happened to anyone real.”

On screen: print preview/calendar, then replay evidence panel.

### 3:30–4:00 — disclosure and close

“I directed the product, constraints, acceptance tests and demo. Muse helped with research and planning. Devin wrote and tested the implementation from my briefs; [RIYANSH: say exactly what you reviewed or changed]. The product itself uses no AI decisions — just transparent deterministic code and labelled assumptions. Try the bundled street offline, or try a UK postcode. The question it leaves you with is simple: who is still checking on Day Five?”

## Recording checklist

- App visible within first 10 seconds.
- Captions enabled and checked.
- SAMPLE/MODELLED/LIVE/OFFICIAL labels visible when numbers are discussed.
- Do not say “calibration”, “prediction”, “death risk for Mrs A”, “real vulnerable people”, “agents”, or “data fusion”.
- If live data fails during recording, say the optional panel is unavailable and continue with the bundled path.
- Keep a backup take using only offline mode.
