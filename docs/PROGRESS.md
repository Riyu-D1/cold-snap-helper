# Build progress — Day Five: The Street That Freezes

This file is the session memory. It is updated after every chunk so a fresh session can resume without user input.

## Current state

- Current chunk: 4 — December 2022 replay, weakest-link loop and honesty panel.
- Branch: `devin/dayfive-full-build`.
- App status: offline core plus optional live postcode context complete and tested.
- Next action: implement chunk 4 exactly from `docs/DEVIN-BRIEFS.md`.

## Process decisions

- The user explicitly directed one continuous autonomous build in a single session, so chunks are committed sequentially on one integration branch rather than paused for seven separate review cycles. This deviates from the original one-branch-per-chunk process but preserves chunk-sized commits, acceptance tests, and PROGRESS updates. Decision recorded 10 Dec 2026.
- Main must always run. No chunk is considered complete until its acceptance tests pass.
- Node is available on this VM at `~/.nvm/versions/node/v24.22.3/bin/node` but not on the default PATH; commands below use an exported PATH prefix.

## Chunk tracker

| Chunk | Status | Evidence |
|---|---|---|
| 1 engine | Complete | `node --test tests-js/`: 10/10 pass; `node tools/sim-summary.mjs --runs 1000`: coldest day 2 (2026-12-16), thaw day 4 (2026-12-18), peak-need day 8 (2026-12-22), Day Five marker day 7; stop-at-thaw highlighted still-unvisited 40.4%, continue-to-Day-Five 6.7%; runtime 169.1 ms for both policies |
| 2 street UI/offline core | Complete | `node --test tests-js/`: 16/16 pass; `node tools/ui-smoke.mjs`: PASS at 360px, no horizontal scroll, zero external resources, full offline journey after network emulation offline, 2 A/B rows, 12 timeline days, 12 print rows; GUI manually inspected in Chrome; load-to-street 41 ms in smoke test; JS payload about 56 KB transferred |
| 3 live context | Complete | `node --test tests-js/`: 25/25 pass; `node tools/ui-smoke.mjs`: PASS offline at 360px; browser matrix manually verified EN4 8TN live, IV2 3BW Scotland coverage label, CF10 1AA Wales coverage label, invalid postcode plain-English state, one-click return to SAMPLE; UKHSA parser real-page check returned ok with 9 regions refreshed 2026-12-09T11:59:11Z |
| 4 replay + honesty panel | Complete | 30/30 tests; offline replay smoke PASS |
| 5 design/accessibility | Complete | 35/35 tests; normal+throttled smoke PASS |
| 6 hardening/deploy prep | Complete | 39/39 tests; claims/drills/smoke PASS |
| 7 deploy prep/submission docs | Pending | — |

## Test log

Chunk 1, 10 Dec 2026:

```text
node --test tests-js/
# tests 10
# pass 10
# fail 0

node tools/sim-summary.mjs --runs 1000
Coldest day: day 2 (2026-12-16)
Thaw day: day 4 (2026-12-18)
Modelled peak-need day: day 8 (2026-12-22)
Day Five marker: day 7 (2026-12-21)
Stop at thaw highlighted still unvisited on Day Five: 40.4% of need episodes
Continue to Day Five highlighted still unvisited on Day Five: 6.7% of need episodes
Paired A/B absolute reduction: 33.7%
Runtime for both policies: 169.1 ms
```

Chunk 2, 10 Dec 2026:

```text
node --test tests-js/
# tests 16
# pass 16
# fail 0

node tools/ui-smoke.mjs
status PASS
viewport 360px wide
horizontalScroll 360px scrollWidth vs 360px clientWidth
loadToStreetMs 41
externalResources []
offlineJourney abRows 2, timelineDays 12, printRows 12, dayText Day 7 · 21 Dec

Manual GUI check
Street loaded in Chrome, Mrs A visible and highlighted, plan controls visible, Run clicked,
A/B results matched CLI exactly (40.4% stop vs 6.7% continue), scrub to Day 7 worked,
print calendar rows/provenance generated. No console errors observed.
```

Chunk 3, 10 Dec 2026:

```text
node --test tests-js/
# tests 25
# pass 25
# fail 0

node tools/ui-smoke.mjs
status PASS, 360px, no horizontal scroll, offline journey unchanged

Manual live matrix in Chrome
EN4 8TN: live forecast loaded and engine rerun successfully
IV2 3BW: live forecast loaded; UKHSA panel correctly says England-only / not “no alert”
CF10 1AA: live forecast loaded; Wales gets the same correct coverage state
invalid input: plain-English postcode error; prior demo remains intact
proxy killed/static local server: UKHSA panel shows unavailable plus official link
back to bundled street: one click restores SAMPLE provenance and reruns

Payload/fetch evidence
postcodes.io response 1,853 bytes; Open-Meteo response 17,234 bytes for EN4 8TN;
UKHSA upstream page 315,533 bytes; warm-space bundle 1.66 MB lazy-loaded only in live mode.
Browser made one postcodes.io call plus one Open-Meteo call per uncached postcode.
Cache: one hour per postcode in localStorage, stale cache labelled after 429/network/postcode failure.
UKHSA real-page parser check: status ok, 9 regions, refresh 2026-12-09T11:59:11Z.
```


Chunk 4, 10 Dec 2026:

```text
node --test tests-js/
# tests 30
# pass 30
# fail 0

node tools/ui-smoke.mjs
status PASS
viewport 360px wide
horizontalScroll 360px scrollWidth vs 360px clientWidth
externalResources []
offlineJourney abRows 2, timelineDays 12, printRows 12
replay timelineDays 21, printRows 21, hasWeakestLink true, improvementShown true
```

Replay evidence:
- Bundled ERA5/Open-Meteo archive for a London reference point covers 2022-12-05 through 2022-12-25.
- Modelled markers: coldest 2022-12-16; thaw 2022-12-19; peak need 2022-12-20; Day Five 2022-12-21.
- Default-plan paired replay: Mrs A still unvisited on Day Five 148/756 (19.6%) when stopping at thaw versus 51/756 (6.7%) when continuing to Day Five.
- Weakest-link rule: top failure `missedReply`; first text became a call. Still unvisited moved 51/756 to 50/756 (6.7% to 6.6%). This small honest effect is documented rather than hidden.
- Documented windows have citations in docs/REPLAY.md: NHS England Level 3 alert (9–16 Dec) and Met Office extension/ice/transition (18–19 Dec).


Chunk 5, 10 Dec 2026:

```text
node --test tests-js/
# tests 35
# pass 35
# fail 0

node tools/ui-smoke.mjs
status PASS
loadToStreetMs 176 (normal local cold profile)
offlineJourney printPages 1
keyboardFocus reached skip link -> nav -> large text -> postcode -> replay -> every plan control -> runButton
reducedMotion true
offlineReload controlled true, moduleHidden true, largeTextPressed true

THROTTLED=1 node tools/ui-smoke.mjs
status PASS
loadToStreetMs 913 (360px mobile, 150ms latency, 200kB/s download, 4x CPU throttle)
printPages 1
offline service-worker reload PASS
```

Payload report, uncompressed local files:
- Initial core app shell: 119,352 bytes (HTML, CSS, core UI/renderer/simulation modules).
- December 2022 replay data: 52,421 bytes, dynamically imported only for replay.
- Live weather/panel modules: 14,132 bytes, dynamically imported only for live postcode mode.
- Warm-space bundle: 1,739,314 bytes, lazy-loaded only for live postcode mode.
- No external fonts, frameworks, CDN assets, or runtime build step.

Screenshot evidence:
- 11 captioned Devpost gallery screenshots captured in docs/screenshots/ and indexed in docs/SCREENSHOTS.md.


Chunk 6, 10 Dec 2026:

```text
node --test tests-js/
# tests 39
# pass 39
# fail 0

node tools/ui-smoke.mjs
status PASS
loadToStreetMs 125
judgePathMs 1542 browser-driven, no console errors
printPages 1
offline service-worker reload PASS
keyboard/reduced-motion/large-text checks PASS

node tools/check-claims.mjs
Result: PASS — all checked quoted simulation/replay numbers match fresh runs.

node tools/failure-drills.mjs
Overall: PASS — 12/12 drills passed.

Determinism audit:
grep -RInE 'Math\.random|Date\.now|new Date' static/js/sim
no forbidden clock/random APIs in static/js/sim
```

Deploy preparation evidence:
- `vercel.json` added for `/`, `/styles.css`, `/sw.js`, and `/js/*` rewrites into `static/`; `/static/*` remains directly served; service worker responses are no-cache.
- `render.yaml` added as an optional static mirror using `runtime: static` and `staticPublishPath: static`.
- `static/js/config.js` added for configurable `DAYFIVE_API_BASE`; default empty means same-origin `/api/ukhsa`.
- `docs/DEPLOY.md` contains click-by-click Vercel deployment, logged-out and phone verification, optional live checks, Render mirror, rollback, and pre-judging routine.
- README refreshed to describe the finished app and honest Devin/Muse/Riyansh division of work.
- No deployment was performed and no hosting account was touched.

## Decisions made

- Node 24/22 do not treat a bare directory argument as a test entry in this repo layout. Added `tests-js/index.js` importing the test modules so the brief's exact command `node --test tests-js/` runs successfully.
- Installed Node 22.24.0 through the pre-existing nvm installation because the VM default PATH had no node binary. This is environment tooling, not a project dependency.
- `rngStream.next()` now uses an explicit sequence counter; the first implementation accidentally reused sequence key 0. This changed generated street traits and simulation counts before any UI depended on them.
- The UI always runs both paired policies for comparison; the stop/continue radio chooses which result drives the representative street and fridge calendar.
- A fixed provenance dock keeps the SAMPLE badge visible while scrolling. A module-loading fallback message remains if JavaScript modules cannot load.
- Timeline wording uses “modelled needs so far” because demand is cumulative need onset, while “still unvisited” is the unresolved subset.
- Open-Meteo ensemble freeze probability, UKPN incidents, and EA flood warnings are deliberately cut as optional extras; live postcode weather, UKHSA alert context, and warm spaces are the implemented live layer.
- Open-Meteo can return an incomplete final forecast day with null temperatures. The mapper truncates at the last complete day and records a visible warning rather than inventing weather. Cache key version bumped to v2 so older untruncated cached payloads are not reused.
- Before final replay numbers were generated, the continue-to-Day-Five policy was corrected to continue to the computed Day Five index for the active horizon rather than the sample-horizon default. This is logged in docs/REPLAY.md as a policy-definition correction, not a parameter retune.
- Service worker shipped because update/offline behaviour is verified: versioned same-origin app-shell cache, network-first documents, cache-first static assets, old cache deletion on activation, and no interception/caching of cross-origin LIVE postcodes.io/Open-Meteo/UKHSA requests. Registration is deferred until after load so it does not compete with first paint.
- Replay archive and live-control modules are dynamically imported so the judging path stays small; bundled data remains offline-available through the service worker after first load.
- The mobile delta card is sticky at the top rather than bottom because the first bottom-sticky implementation overlapped the results table in screenshots.
- Print CSS was compacted after actual Chrome print-to-PDF output measured 2 A4 pages; it now measures 1 page in the automated smoke test.
- A failure drill exposed raw postcode network errors. `lookupPostcode` now wraps network failure in the same plain-English postcode-service fallback as HTTP failure; the drill then passed.
- Render Blueprint syntax uses `runtime: static` rather than deprecated `env: static`, checked against Render documentation.
- EA flood warnings are explicitly absent from failure drills as a product dependency because that optional panel was cut in chunk 3; the drill records this rather than pretending coverage exists.
- Warm-space source GeoJSON contained invalid NaN coordinate tokens. The bundling script skips affected records and records a source warning; 9,541 usable records remain in a 1.66 MB pruned bundle.

## Data/source issues and fallbacks

- Open-Meteo final forecast day can be null; handled by labelled truncation.
- The December 2022 archive window was extended beyond the example end date in DECISION.md (20 Dec) to 25 Dec because the lagged Day Five outcome would otherwise be truncated; justification and sources are in docs/REPLAY.md.
- Warm spaces GeoJSON is not strict JSON because some records contain NaN coordinates; invalid records are skipped, never silently repaired.
- UKHSA documented API metric was already known empty and is not used. The page parser now handles small per-region timestamp differences inside the newest nine-region block.

## Not done / suggested

- Optional Open-Meteo ensemble freeze probability; UKPN live faults; EA flood warnings. These are explicitly cut unless time remains after required work.

## Resume instructions

Read `README.md`, `docs/DECISION.md`, `docs/IDEA.md`, `docs/DEVIN-BRIEFS.md`, then this file. Continue with the first pending/incomplete chunk in the tracker. Use `PATH="$HOME/.nvm/versions/node/v22.24.0/bin:$PATH"` before Node commands.

Chunk 7, 10 Dec 2026:

```text
node --test tests-js/
# tests 57
# pass 57
# fail 0

node tools/ui-smoke.mjs
status PASS
viewport 360px wide
horizontalScroll 360px scrollWidth vs 360px clientWidth
loadToStreetMs 120
judgePathMs 1607 browser-driven, no console errors
externalResources []
offlineJourney printPages 1
replay timelineDays 21, printRows 21, hasWeakestLink true, improvementShown true
offlineReload controlled true, moduleHidden true, reducedMotion true, largeTextPressed true

node tools/check-claims.mjs
Result: PASS — all checked quoted simulation/replay numbers match fresh runs.

node tools/failure-drills.mjs
Overall: PASS — 12/12 drills passed.
```

Feature freeze and parameter freeze:
- Feature freeze is now in force for the hackathon submission. No new app features are being added.
- `PARAMS_VERSION` remains `2026-12-10.chunk1`; no simulation parameter values were retuned after replay numbers were recorded.
- `docs/REPLAY.md` carries the parameter-freeze log and the exact fresh-run numbers quoted by the UI and claims audit.

Submission-pack work completed:
- `LICENSE` added: MIT licence, copyright 2026 Riyansh Diwan.
- `docs/BRIEFS-LOG.md` added: chunk-by-chunk implementation index, commit hashes, final integrated PR link, and `[RIYANSH: ...]` review placeholders.
- `docs/SUBMISSION.md` added: honest checklist, Devpost draft, verified accomplishments, deployment instructions, known limits, and a four-minute video script. The app is on screen in the first 10 seconds. Placeholders remain deliberately marked `[RIYANSH: ...]` because only Riyansh can truthfully fill them.
- `docs/SCREENSHOTS.md` indexes 11 evidence screenshots plus `docs/screenshots/12-devpost-thumbnail.jpg`; all are captioned and stored locally in the repo.
- `tests-js/submission.test.mjs` checks the placeholders, disclosure, first-10-seconds video requirement, licence/thumbnail/screenshot/briefs-log existence, and that owner-pending checklist rows are not falsely marked complete.

Final integrated pull request:
- <https://github.com/Riyu-D1/cold-snap-helper/pull/1>

Post-review correctness update, 10 Dec 2026:
- Devin Review found 8 concrete defects in the first integrated PR. All 8 were fixed in separate commits and triaged as resolved on the PR: Vercel `/index.html` precache routing, routine-visit overlap, escalation delay semantics, escalation/scheduled-check ordering, printed-calendar contradiction, service-worker caching of `/api/`, weakest-link form syncing, and truncated Day Five horizons. A second review round then found and fixed the thaw-cutoff visit loss; the printed ladder now also explains that cutoff explicitly. A follow-up review round fixed missing-thaw provenance, and weakest-link extra check-ins are now visible editable controls rather than hidden state, with the suggested added check itself removable.
- Full tests after those fixes, the second-round thaw-cutoff fix, and the missing-thaw labelling fix: `node --test tests-js/` 57/57 pass.
- The December 2022 replay numbers changed slightly because the engine now models visit capacity and escalation timing correctly. Current fresh-run numbers are 148/756 (19.6%) stop versus 51/756 (6.7%) continue; `docs/REPLAY.md` and `docs/CLAIMS.md` are the authoritative current claims.

Final GUI verification, 10 Dec 2026:
- Full GUI test pass completed in Chrome at a true 400 CSS px phone viewport with a whole-session console/exception monitor. All core visible features passed: initial SAMPLE street, plan controls, editable/removable weakest-link extra check-ins, 1,000-run paired A/B, results/timeline/failure modes, print calendar and dynamic cutoff text, playback scrubber, large text persistence, keyboard focus, reduced motion, honesty/provenance, December 2022 replay, valid and invalid live postcode handling, graceful panels, service-worker offline reload, and no horizontal scrolling. Zero JavaScript exceptions were recorded.
- Two cosmetic defects found by that pass were fixed: hidden live-context skeleton panels are now actually hidden and do not retain stale loading text after failures; the fixed provenance dock no longer overlaps end-of-page content.
- Final automated evidence after those fixes: `node --test tests-js/` 57/57 pass; `node tools/ui-smoke.mjs` PASS with judgePathMs 1607, printPages 1, no external resources, no browser errors; throttled smoke PASS with loadToStreetMs 970; `node tools/failure-drills.mjs` PASS 12/12.

Final definition-of-done status:
- All 7 chunks complete: PASS.
- Exact test command `node --test tests-js/`: 57/57 pass.
- Offline phone-sized judging journey: PASS in automated browser smoke at 360px with no network on reload through the service worker.
- Bundled street loads instantly, plan builder, 1,000 simulations, paired stop-at-thaw versus continue-to-Day-Five A/B, failure-mode ranking, and one-page fridge calendar: PASS in browser smoke and print-to-PDF measurement.
- Optional live postcode mode: implemented with LIVE labels and graceful OFFLINE/SAMPLE-style fallbacks. Open-Meteo is fetched browser-direct and never proxied.
- Static deploy-ready folder: PASS by configuration and documented verification, but no hosting deployment was performed because the brief forbids Devin from touching hosting accounts.
- `docs/DEPLOY.md`: complete click-by-click Vercel runbook plus optional Render mirror.
- Submission pack with AI/Devin disclosure and four-minute video script: drafted, with truthful placeholders for Riyansh.
- README updated to describe the finished app accurately.

Known limits and unverified items:
- This is a planning stress test, not a prediction about any person or street.
- No outcomes are or should be inferred beyond visit/logistics statuses; the app does not predict deaths, illness, injury, or individual risk.
- December 2022 replay uses ERA5 reconstructed Open-Meteo archive data at a London reference point, not street-level observed weather or ground truth.
- The weakest-link loop is intentionally transparent and shallow: it tests one explainable change and reruns the paired simulation. It does not discover optimal interventions or estimate real-world effect sizes.
- Live UKHSA context depends on parsing a public page or optional `/api/ukhsa`; failure is expected to be labelled rather than hidden.
- The warm-space data bundle is large and stale-prone; it is SAMPLE/offline-context support, not a live service directory.
- Logged-out deployment, real mobile-device testing, Devpost submission, video recording, placeholder replacement, and final account-side checks are still owner actions. They are explicitly FAIL/pending in `docs/SUBMISSION.md` until Riyansh performs them.

Exact next steps for Riyansh:
1. Open the PR and review the diff/screenshots: <https://github.com/Riyu-D1/cold-snap-helper/pull/1>
2. Merge or deploy the branch as-is using `docs/DEPLOY.md` (Vercel static, no build command).
3. In a fresh logged-out browser, complete the judge path in under one minute and run the optional postcode checks listed in DEPLOY.md.
4. Record the four-minute video using the script in `docs/SUBMISSION.md`; keep the app on screen in the first 10 seconds.
5. Replace every `[RIYANSH: ...]` placeholder in SUBMISSION.md/Devpost text with first-person facts, including the honest AI/Devin/Muse disclosure.
6. Submit on Devpost before Sunday 20 Dec 2026, 22:00 London.

---

## Award-standard presentation redesign, 11 Dec 2026

Scope control verified before and after implementation:

- `git diff c9272fa -- static/js/sim` is empty: simulation engine, parameters, weather scenarios, seeds, and results mathematics are untouched.
- `git diff c9272fa -- static/js/live` is empty: postcode, Open-Meteo, UKHSA, warm-space fetching, caching, and fallback logic are untouched.
- Test assertions were strengthened, not weakened: suite grew from 57 to 60 tests. New checks cover offline font assets, reduced-motion static final frame, presentation-only count-ups, palette/gradient discipline, and cache versioning.
- Exact seeded results remain unchanged. The claims audit re-ran the paired sample and verifies 40.4% stop-at-thaw versus 6.7% continue-to-Day-Five still unvisited, an absolute reduction of 33.7%; GUI verification confirmed that those seeded results render correctly in the redesigned interface.

Design work completed:

1. `docs/DESIGN.md` documents the system before application: exact dark tokens, one amber family, one Nothing-red danger colour, no purple, no blue accent, no gradients except the single soft amber hero aura, typography, spacing, radius, street language, motion, and print rules.
2. Self-hosted Geist Sans, Geist Mono, and Doto are local `.woff2` files in `static/fonts/` with OFL licence texts. They are browser subsets covering Basic Latin, Latin-1, and product punctuation/symbols; no Google Fonts or external font CDN is used.
3. Hero rebuilt around the exact demo line, mono eyebrow, Doto `1,000`/`DAY 5`, one amber pill action, and the street immediately below. The primary action is visible in the first mobile viewport.
4. Canvas street rebuilt as a near-black architectural night scene: 48 minimal houses, hairline rooflines, small windows, scarce amber lit windows, brightest highlighted resident, deterministic accumulating dot-matrix frost, and red reserved for still-unvisited.
5. Paired A/B streets render side-by-side on desktop and stacked on mobile with mono uppercase `STOP AT THAW` / `CONTINUE TO DAY FIVE` labels. They follow the same representative day and visibly diverge after the thaw.
6. Planner, results, failure modes, replay, live context, honesty panel, sticky translucent header, provenance presentation, focus states, mobile layout, and large-text mode were restyled to the same system.
7. Results use large Doto reliability numerals, a plain-English delta, hairline-divided ranked failure list, and no chartjunk/pie charts. Count-up motion is presentation-only and disabled under reduced motion.
8. Printable fridge calendar redesigned as a one-page black-and-white instrument panel with mono labels, hairline rules, Doto day numbers, blanks, dynamic plan rows, escalation ladder, emergency numbers, and provenance.
9. Mobile provenance is static end-of-page chrome rather than a fixed overlay, fixing the GUI-found overlap without removing inline provenance badges.
10. Simulation execution now uses two module workers for the stop/continue policies when available, with exact synchronous fallback. The unmodified engine and same seeds/inputs are used; this keeps count-up and scrolling responsive and does not change any result.

Before/after evidence preserved in-repo:

| Surface | Before | After |
|---|---|---|
| Mobile hero | `docs/screenshots/before-redesign/01-street-hero-mobile.jpg` | `docs/screenshots/01-hero-mobile.jpg` plus `01-hero-desktop.jpg` |
| Plan builder | `docs/screenshots/before-redesign/02-plan-builder.jpg` | `docs/screenshots/02-plan-builder-mobile.jpg` plus `02-plan-builder-desktop.jpg` |
| Paired A/B | `docs/screenshots/before-redesign/03-paired-ab-delta.jpg` | `docs/screenshots/05-paired-ab-delta-mobile.jpg` plus `05-paired-ab-delta-desktop.jpg` |
| Day Five street | `docs/screenshots/before-redesign/04-day-five-street.jpg` | `docs/screenshots/06-day-five-street-mobile.jpg` plus `06-day-five-street-desktop.jpg` |
| Print calendar | `docs/screenshots/before-redesign/11-print-fridge-calendar.jpg` | `docs/screenshots/13-print-fridge-calendar-mobile.jpg` plus `13-print-fridge-calendar-desktop.jpg` |
| Devpost thumbnail | `docs/screenshots/before-redesign/12-devpost-thumbnail.jpg` | `docs/screenshots/12-devpost-thumbnail.jpg` |

Screenshot/thumbnail work:

- Old root gallery replaced. Every one of 13 screens now has both a 1440px desktop capture and a 400px phone-width capture in `docs/screenshots/`, indexed in `docs/SCREENSHOTS.md`.
- `tools/capture-screenshots.mjs` regenerates the gallery deterministically through the real browser journey.
- `tools/make-thumbnail.py` regenerates the 1280×720 Devpost thumbnail from the redesigned street evidence using the local product fonts.

Final redesign verification:

```text
node --test tests-js/
# tests 60
# pass 60
# fail 0

node tools/ui-smoke.mjs
status PASS
viewport 360px wide
horizontalScroll 360px scrollWidth vs 360px clientWidth
loadToStreetMs 120
judgePathMs 1600 browser keyboard-access journey
navigationLoadEventMs 61
externalResources []
offlineJourney abRows 2, timelineDays 12, printRows 12, printPages 1
reducedMotionInitialFrame Day 11 · 25 Dec
abCanvasWidths [281, 281]
offlineReload controlled true, moduleHidden true, reducedMotion true, largeTextPressed true
failures []

THROTTLED=1 node tools/ui-smoke.mjs
status PASS
loadToStreetMs 954
judgePathMs 2552 strict keyboard-access audit path at 150ms latency, 200kB/s download, 4x CPU throttle
printPages 1
offline service-worker reload PASS
no external resources and no browser errors

node tools/pointer-perf.mjs
status PASS, loadToStreetMs 100, pointerJudgePathMs 268, simulationMs 86, parallelSimulation true

THROTTLED=1 node tools/pointer-perf.mjs
status PASS, loadToStreetMs 1027, pointerJudgePathMs 1563, simulationMs 414, parallelSimulation true
```

Performance notes:

- The pointer/tap technical judge path is under 2 seconds even under the throttled mobile profile: 1,563ms measured. The longer 2,552ms `ui-smoke` number is not a tap path; it deliberately tabs through every header and planner control as an accessibility audit before pressing Enter.
- `tools/serve-static-gzip.mjs` is test infrastructure only. It serves text assets with gzip so the throttled measurement resembles the production static hosts documented in DEPLOY.md rather than Python's uncompressed development server. The app still requires no build step.
- Initial uncompressed core text payload measured by the claims audit after the final rebuilt interface and review fixes: 181,233 bytes. Font files are separate compressed `.woff2` assets and are pre-cached for offline use.
- Module workers are UI orchestration only. `static/js/sim/` remains byte-for-byte untouched from merged `main`.
- Service-worker install requests use `cache: "no-cache"` so a versioned redesign cache cannot silently reuse heuristically cached old shell assets. `vercel.json` already serves `sw.js` itself with `cache-control: no-cache`.

Claims/failure verification:

```text
node tools/check-claims.mjs
Result: PASS — all checked quoted simulation/replay numbers match fresh runs.

node tools/failure-drills.mjs
Overall: PASS — 12/12 drills passed.
```

GUI verification:

- Comprehensive GUI pass completed in Chrome at desktop and a true 400 CSS px phone viewport with recording `/home/ubuntu/screencasts/rec-7e60dff8-3e4d-419a-88d1-403e09d1110f/rec-7e60dff8-3e4d-419a-88d1-403e09d1110f-edited.mp4`.
- Passed: hero typography/CTA, self-hosted fonts, plan controls, 1,000-run paired A/B, identical seeded results, diverging paired canvases, failure modes, weakest-link rerun, playback/scrubber, one-page print preview, December 2022 replay and citations, valid EN4 8TN live mode, invalid-postcode error path, UKHSA/warm-space graceful panels, keyboard order, visible focus, large-text persistence, service-worker offline reload with local fonts, and zero JavaScript exceptions.
- The GUI pass found the mobile fixed provenance dock overlapping content; this was fixed afterward by making the dock static end-of-page chrome on narrow screens. Automated mobile smoke was re-run after the fix and passed with no horizontal scroll or browser errors.
- Reduced-motion runtime behaviour could not be emulated by the GUI agent harness, but the automated browser smoke does run with `prefers-reduced-motion: reduce` and verifies the static final frame (`Day 11 · 25 Dec`), offline reload, large text, and full journey. No manual OS-level reduced-motion check has been performed.
- The GUI pass observed one environment-level network flake: an invalid-postcode browser request stalled for about 60 seconds before the correct error. Curl returned quickly and no app exception occurred. Fetch/fallback logic was deliberately not changed because the redesign brief forbids touching it.

Post-review hardening after automated review of `44b4caa`:

- Local gzip test server returns 400 for malformed URL encoding instead of crashing (`08cce3e`).
- Vercel now rewrites root-relative `/fonts/:path*` requests to `/static/fonts/:path*`, so the offline shell can precache fonts when deployed through the documented Vercel routes (`fa94610`).
- Street introduction stacks below 720px; a 450px browser capture confirms the resident text is no longer clipped (`e04cb79`).
- Paired canvas screen-reader descriptions update per policy/day with each side's own state counts, verified in browser smoke at Day 7 (`9623019`).
- Pressing Play on the final frame rewinds to Day 0 and starts playback, including after a reduced-motion run; smoke still verifies the initial reduced-motion frame is static Day 11 (`020116e`).
- Offline shell cache bumped to `dayfive-shell-2026-12-11-redesign12` after those shell changes (`cf0d6b0`).


Redesign definition-of-done status:

- Stranger-facing first screen states the product line and shows one clear action within the first viewport: PASS by desktop/mobile captures and GUI.
- All tests green: PASS, 60/60.
- Offline journey green: PASS, including service-worker reload and local fonts.
- One-page print: PASS by print-to-PDF and real print-preview GUI inspection.
- `docs/DESIGN.md`: PASS.
- README screenshots/design description updated: PASS.
- Devpost thumbnail regenerated: PASS.
- Before/after screenshots, test evidence, and deployment notes recorded here: PASS.
- Deployment performed by Devin: NO — deliberately unchanged. `docs/DEPLOY.md` remains the owner runbook; deploy from `main`/the merged redesign branch as static files with no build command.

Known redesign-specific limits:

- Screenshots are browser evidence, not a substitute for the automated tests; live weather content in them is time-stamped and will naturally differ later.
- The invalid-postcode slow-network edge remains a pre-existing live-mode limitation and is not a redesign regression.
- Optional UKHSA still shows the documented graceful fallback on purely static hosting because `/api/ukhsa` only exists after deployment to Vercel.

---

## Industrial-utilitarian rebuild, 14 Dec 2026 — baseline before code changes

Skills installed and read before UI changes:

- `design-taste-frontend` at commit `952435f63acece7d2fcb4b4d3c1786c1c43603e0`; read `SKILL.md` plus the required copy, voice, system, layout, and software-section guidance.
- `frontend-design` at commit `7104b62a71894b8bb52876c2e7add687eb7a97c4`; read `SKILL.md` in full.
- `web-design-guidelines` at commit `18e8440f8e9eebe072fe1617bf19af957e942a97`; read `SKILL.md`; the bundled rule file will be re-read and applied as the final audit.
- The installer flags `design-taste-frontend` as a critical security risk because parts of its library/scripts can fetch external material and run browser automation. I will not fetch remote design assets or execute arbitrary skill library content. Its local audit scripts will be inspected/used only against the local app; design guidance is treated as craft guidance, not permission to exfiltrate data, touch the network, or override product honesty rules.
- Plain Playwright is installed as a development-only verification tool. Runtime remains frameworkless static HTML/CSS/JS with no build step.

Design direction, named before implementation: **industrial utilitarian editorial**. It is a precision instrument for a winter night, not a lifestyle landing page. The memorable anchor is the frost-covered 48-house street rendered as a sparse black instrument diagram, with one amber window meaning someone was checked and red reserved only for still-unvisited. Dot-matrix numerals are the instrument readout, not decoration.

Subjective DFII planning score, using `frontend-design` only as a discussion aid: Impact 4, Fit 5, Feasibility 4, Performance 5, Consistency risk 2 → **16/19**. This is a hypothesis, not evidence; screenshots and audits decide.

Mandatory differentiation answer: with the logo removed, this should still be recognisable as the black winter-street instrument: 48 hairline houses under accumulating frost, dot-matrix time/temperature/readout numerals, one amber checked window, and a hard red failure state.

Baseline evidence captured before any UI edit: `docs/screenshots/rebuild-before/` contains ten application states at 1440×900, 1024×768, 768×1024, and 390×844 (40 screenshots).

Written critique of the current app, from those screenshots rather than memory:

1. **The hero does not show the product.** At 1440 and 390 the first viewport is dominated by centred type and a button; the street itself is below the fold or too low/small to carry meaning. A stranger can repeat the line but cannot see what the product is in five seconds.
2. **The composition is generic centred-template layout.** The headline, lede, metrics and CTA are centred in a wide black void. That violates the chosen industrial-editorial stance and the taste skill's equal-edge/grid guidance. It looks like a dark AI landing page, not an instrument.
3. **The street visual lacks presence.** In paired results the two streets are thin, low-contrast strips inside large panels. Houses are illegible as architecture; frost and state changes do not read at normal viewing distance. The one visual asset that makes this product memorable is currently the weakest element.
4. **Large empty black margins make sections feel unfinished.** Planner, live, replay and honesty screenshots show floating panels surrounded by dead space rather than controlled negative space. Content edges do not consistently align, especially at 1440.
5. **One-section-per-screen is not established.** Tiles cut through cards, headers, and neighbouring sections. Several screenshots show the tail of one panel and the start of another rather than an intentional screen.
6. **The plan builder is a form, not a feedback instrument.** Controls are visually repetitive and there is no immediate plan summary/street consequence beside them. At 390 the user must scroll through many similar rows before reaching the run action; the journey does not feel inevitable.
7. **The run state is visually absent.** The `03-running` screenshots mostly show the same planner because the run is fast; there is no persuasive dot-matrix count/freeze sequence. The brief's run moment is currently not a moment.
8. **Results have no single dominant answer.** The amber delta card is large but competes with tables, labels, panels, failure bars and multiple numerals. A judge seeing only this screen has to assemble the point rather than receiving it immediately.
9. **The A/B comparison does not visibly diverge strongly enough.** The paired strips are present, but small scale and weak state encoding make the policy consequence hard to compare without reading the table.
10. **Failure modes are dense administrative text.** Ranking exists, but type sizes and row structure do not establish a clear first/second/third operational readout.
11. **Live/replay/honesty sections repeat the same panel recipe.** They look like stacked website cards, not parts of one instrument. Their isolated placement creates dead space and visual monotony.
12. **Accent discipline is unstable.** Amber is correctly reserved in meaning, but a large amber results card makes it decorative rather than a precise signal. Red is almost invisible except in tiny state marks.
13. **The fridge calendar is functional but not designed.** It resembles a dense spreadsheet scaled down to A4. Rows, day numbers, blanks, escalation and provenance need a much clearer print hierarchy for actual fridge use.
14. **Type hierarchy relies too much on centred scale.** The hero is big, but downstream labels are tiny and similar. The design does not yet use the industrial system of large readouts, precise mono metadata, hairline rules and aligned columns.
15. **Craft conflicts recorded now:** the taste system discourages tracked all-caps labels and visible SAMPLE labels, while this product brief explicitly requires uppercase mono labels and provenance badges. Product honesty and the user's explicit direction win those conflicts. The taste system's marketing-page assumptions also do not map exactly onto an interactive simulation tool; its layout, edge, motion, memorability and audit principles still apply.

Baseline verdict: the current app is functional but visually weak because the product's real object — the freezing street — is subordinate to generic type and panels. The rebuild must make the street/instrument the interface, not an illustration inside cards.

### Rebuild iteration evidence, 14 Dec 2026

Iteration screenshots were captured in real headless Chrome at all four required widths after the first rebuild pass. Written critique and fixes:

1. Hero/landing: the editorial headline, CTA, dot-matrix facts, and street now appear together and the street is recognisably architectural. First-pass flaws were a hard-edged amber aura, clipped street footer, and overlapping canvas metadata at 390px. Fixed by making the aura a bounded soft glow, reducing hero top/headline space, enlarging houses, and hiding the right-hand canvas annotation on compact widths.
2. Planner: the two-column form/readout is aligned and the controls are legible. First-pass flaws were a broken readout grid that wrapped one word per line, truncated mobile escalation copy, dead vertical space before the section, and no adjacent feedback on small screens. Fixed by correcting grid placement, stacking escalation controls on mobile, exact screenshot scroll framing, and adding immediate plaintext feedback under each control group as well as the live readout panel.
3. Run: the counter is visible in the planner rather than a spinner, with a keyboard-reachable Skip button. It is synchronised to a frost-only street progression while the paired workers finish; skipping skips theatre, not computation or honesty. Reduced motion gets no forced animation.
4. Results: the first screen now carries one dominant dot-matrix delta, one plain-English sentence, and the paired streets below it. The final frame is used initially so the thaw/Day Five divergence is visible immediately; users can scrub backwards exactly. The heading/provenance still needed tighter framing in some captures, which the corrected screenshot scroll helper now handles.
5. Live/replay: the first iteration still had too much empty black ground. Typographic data-path/archive panels and factual step rows were added so the sections fill space with product information rather than stock decoration.
6. Calendar: print hierarchy is much stronger than the old spreadsheet, but browser-screen print emulation exposed edge-to-edge width and a misleading black lower viewport. Fixed the print sheet to a centred A4-width measure and white viewport background; the one-page PDF assertion remains part of smoke.
7. Cross-cutting: equal content edges are now driven by one shell measure, the fixed nav is opaque, no blur/translucent nav is used, radius is removed from controls, uppercase mono metadata is consistent, and amber/red retain their meaning.

Remaining honest concern after this iteration: the mobile planner is necessarily long. The adjacent feedback lines make every control consequential where the control is used, while the fuller readout follows the form; this is the mobile trade-off rather than a hidden-state failure.

### Final industrial-utilitarian evidence and audits, 14 Dec 2026

Step-0 addendum compliance:

- `node -v` was `v22.24.0` before installing the skills.
- `design-taste-frontend`, `web-design-guidelines`, and `frontend-design` were installed globally/non-interactively with `npx skills add -g -y`; each installed `SKILL.md` existed and was read in full.
- Skill folders and `skills-lock.json` are not committed. The accidental tracked `skills-lock.json` was removed and ignored; local `.agents/` content is tooling only.
- The taste skill's company/photography assumptions were scoped as instructed. Its art-direction, browser-checker and finish-gate discipline were applied; no remote photography or arbitrary external asset fetch was used.

Final screenshot proof:

- `docs/screenshots/rebuild-before/`: 40 baseline captures, ten states × four widths.
- `docs/screenshots/rebuild-after/`: 48 final captures, twelve states × four widths (1440×900, 1024×768, 768×1024, 390×844), generated by `tools/visual-capture.mjs` in real Chrome.
- The twelve final states are indexed in `docs/SCREENSHOTS.md`: landing, planner, plan feedback, running, results, paired streets, failure modes, live, replay, honesty, large text, and print.
- `docs/screenshots/12-devpost-thumbnail.jpg` was regenerated from the new hero street using the local fonts. README and `docs/SCREENSHOTS.md` now point at this evidence rather than the obsolete root JPEG gallery, which was removed.

Final visual self-critique, written from the final contact sheets rather than memory:

1. Landing: now passes the five-second test at all widths. The headline, one action, dot-matrix facts and architectural street are visible together. Desktop has exact left/right edges; mobile now exposes the eyebrow below the fixed nav rather than colliding with it. No unresolved “looks basic” issue.
2. Planner: the form reads as an instrument panel and the run action is visible at desktop/tablet. Mobile remains long by necessity because 44px controls and plain-language feedback are prioritized over fake density. This is accepted as an accessibility trade-off, not hidden state.
3. Plan feedback: the 03 captures prove control edits visibly alter plaintext feedback before running. No dead control was found in the GUI pass.
4. Running: desktop, tablet and phone now show counter plus synchronized freezing street. The transient tablet/phone theatre is intentionally fixed/in-flow during the run so the moment is not below the fold. It is skippable and is not a spinner.
5. Results: one enormous amber dotted number, one plain sentence, provenance and paired streets carry the product. The first screen does not try to explain everything with equal-weight boxes.
6. Paired streets: the divergence is legible at desktop and mobile; red is still reserved for still-unvisited and amber for checked/lit windows.
7. Failure modes: ranked operational rows now begin at the heading after the scroll-margin fix. They are denser than a marketing page, deliberately, because this is evidence rather than decoration.
8. Live: the data-path visual fills the section better than the first iteration. Negative space above it is intentional editorial spacing; the mobile version no longer inflates each step into a near-empty tall card.
9. Replay: the 21-column ERA5 trace is the strongest evidence visual and avoids chartjunk. It reads as part of the same instrument.
10. Honesty: the numerical evidence strip and two bounded explanation panels are plain and rigorous. No stock imagery was added merely to satisfy a generic “visual” rule.
11. Large text: 390px mode remains aligned. GUI testing exposed silent mid-word clipping around 333px; the grid track was corrected to `minmax(0, 1fr)`, and a 333px recheck shows body text contained. At extremely narrow widths the nav remains horizontally scrollable by design.
12. Print: the one-page sheet is intentionally monochrome, ruled, blank-fillable and fridge-ready. It is not a screen screenshot scaled down.

No unresolved “looks basic” item remains from the final four-width review. Accepted limits are the long mobile planner, intentional negative space in live/replay, and the horizontally scrollable nav below the required 390px target.

Taste-skill finish-gate evidence:

```text
First full gate after the rebuild: GATE: FAIL 34 (round 1 of 3)
Final gate after structural/typographic fixes: GATE: OPEN 22 (rounds used up)
```

Real fixes made between those rounds included exact desktop screen alignment, equal nav/content edges, mobile hero collision removal, heading naming, one h3 scale, evidence-strip density, tablet run visibility, and large-text overflow. The remaining 22 are reported honestly rather than hidden:

- `no-visual` on honesty (1): the evidence strip and assumptions register are the product's honest visual evidence; stock photography or decorative imagery would violate the product brief.
- `cta` on honesty (1): a visible closing action exists; the checker appears not to classify it inside this nonstandard app shell.
- `copy-headings` (1 grouped finding): headings now name the stress test/street; the heuristic still rejects the editorial phrasing.
- `section-gaps`, planner fit, mobile hero fold, and honesty height (4): the desktop sections now align to exact 900px screens, but mobile sections grow with accessible content instead of clipping it. This conflicts with the marketing checker’s exact-screen model.
- `one-section` bands (2): the live data-path and ERA5 weather trace are product evidence visuals, not text-only marketing bands; the checker cannot classify DOM/canvas-style instrument graphics.
- `container-edges`, `row-lines`, and `edge-left` grouped findings (12): the outer edges are now aligned; remaining hits are the accessibility skip link/app-shell structure, intentional padding inside bordered instrument cards, chart-axis insets, and editorial split columns. Rebuilding the accessible app into the checker’s exact marketing-site DOM shape would not improve the product.
- `menu-toggle` (1): false positive. The large-text control is a pressed toggle with `aria-pressed`, not a disclosure menu, so `aria-expanded` would be incorrect.

No waivers were filed: more than five structural findings were intentionally accepted, and waiving a token subset would not make the evidence more honest. This is a deviation from a literal `GATE: PASS`, recorded explicitly as required.

Web-design-guidelines final audit:

The bundled rule file was re-read and applied to `static/index.html`, `static/styles.css`, `static/js/ui/dayfive.js`, `static/js/render/street-canvas.js`, and the live UI files. Terse findings and resolutions:

```text
static/index.html:154 - capacity input lacked autocomplete → fixed with autocomplete="off"
static/index.html:219 - representative-day range lacked a meaningful name → fixed with name="representativeDay"
static/js/ui/dayfive.js:500 - dynamic extra-hour select lacked a stable name → fixed
static/js/ui/dayfive.js:505 - dynamic extra-channel select lacked a stable name → fixed
static/index.html:5 + static/styles.css:2692,2696 - transient fixed run UI did not account for phone safe areas → fixed with viewport-fit=cover and env(safe-area-inset-bottom)
```

Other rules checked with no unresolved finding: labels on all controls, semantic buttons/links, skip link, canvas text equivalents, visible `:focus-visible`, no `outline-none`, no paste blocking, correct input types/input modes, no `transition: all`, reduced-motion handling, transform/opacity animation, tabular numerals, balanced headings, touch manipulation/tap highlight, explicit dark `color-scheme`, theme color, native-select colours, preloaded local fonts with `font-display: swap`, no zoom disabling, no image-dimension issue because the product uses canvas rather than `<img>`, no destructive action, no external CDN asset, and no horizontal page scroll in the required 390px journey.

Explicitly justified guideline deviations:

- No loading spinner is used because the user explicitly forbids one; the run state uses a visible counter/freezing street and an interruptible Skip control instead.
- Stateful UI is not URL-synced because this is a linear local-first instrument, not a filter/tab/pagination interface; the controls themselves remain the canonical state and no server/share state exists.
- The postcode field has no example placeholder because a real-looking postcode could be mistaken for a suggested person/place in a product that must not imply real locations. It has a visible label, format validation, and plain corrective errors.
- Headings/labels follow the user's sentence-case editorial and uppercase mono direction rather than generic Title Case.
- Canvas and moment code measure layout where needed for device-pixel rendering and visibility; this is not a React-style render-loop layout read.
- UK 24-hour check-in times and fixed historical replay dates are domain data, not locale-formatting defects; displayed large numbers use `en-GB` number formatting.

Final automated verification:

```text
node --test tests-js/
# tests 60
# pass 60
# fail 0

node tools/ui-smoke.mjs
status PASS
loadToStreetMs 134
judgePathMs 1677 strict keyboard-access audit path
printPages 1
externalResources []
offline service-worker reload PASS
failures []

THROTTLED=1 node tools/ui-smoke.mjs
status PASS
loadToStreetMs 1083
judgePathMs 2770 strict keyboard-access audit path at 150ms latency, 200kB/s download, 4x CPU throttle
printPages 1
offline service-worker reload PASS
externalResources []
failures []

node tools/pointer-perf.mjs
status PASS
loadToStreetMs 131
pointerJudgePathMs 711
simulationMs 130.9
parallelSimulation true

THROTTLED=1 node tools/pointer-perf.mjs
status PASS
loadToStreetMs 1075
pointerJudgePathMs 1706
simulationMs 441.0
parallelSimulation true

node tools/check-claims.mjs
Result: PASS — all checked quoted simulation/replay numbers match fresh runs.
Initial core payload 181233 bytes uncompressed.

node tools/failure-drills.mjs
Overall: PASS — 12/12 drills passed.
```

The 2,770ms throttled `ui-smoke` number is the deliberately strict keyboard-access audit path that tabs through planner controls. The actual pointer/tap judge path under the same throttled mobile profile is 1,706ms, satisfying the under-about-2s requirement.

Final GUI verification:

- Real-Chrome GUI pass completed at desktop and 400/333 CSS px mobile widths with recording `/home/ubuntu/screencasts/rec-0e304961-e3f1-4532-b6b4-937cedfdf11a/rec-0e304961-e3f1-4532-b6b4-937cedfdf11a-edited.mp4`.
- Passed: landing communication/focus, live planner feedback, synchronized run theatre, Skip, results/delta/paired streets/playback/failure modes, weakest-link rerun honesty, one-page print, offline service-worker reload, large-text persistence, no horizontal scroll at 400/333px after the fix, and zero observed JavaScript exceptions.
- The GUI pass exposed large-text clipping at 333px. Cause: mobile grid tracks used `1fr`, whose automatic minimum allowed content to overflow silently under `overflow:hidden`. Fixed to `minmax(0, 1fr)`; a 333px browser recheck shows pitch and hero content contained within the panel. The narrow nav remains intentionally horizontally scrollable.
- Reduced-motion runtime remains verified by automated browser emulation (static final frame and no forced count-up), not by a manual OS-level setting.

Integrity proof:

- `git diff 9ec9f5c -- static/js/sim` is empty. Engine, parameters, weather scenarios, seeds, results maths, and simulation assertions are byte-identical.
- `git diff 9ec9f5c -- static/js/live static/js/data` is empty. Data fetching, caching, fallback logic, and bundled data are byte-identical.
- Exact seeded sample claims remain 40.4% stop-at-thaw versus 6.7% continue-to-Day-Five still unvisited, absolute reduction 33.7%.
- Service-worker cache name remains `dayfive-shell-2026-12-11-redesign12` because test assertions require it; `sw.js` itself changed to include the vendored moment files, so browser update detection still has a byte-different worker and install repopulates the shell.

README/thumbnail/evidence status:

- README now describes the rebuilt industrial-utilitarian interface and points to the 48-capture evidence set.
- `docs/SCREENSHOTS.md` indexes all twelve final states and removes reliance on stale root JPEGs.
- `docs/SUBMISSION.md` now refers to the twelve-state four-width evidence set.
- The Devpost thumbnail was regenerated from the new hero street at 1280×720.

Commit-shape note: the user asked for commits per screen. The actual commits are grouped by interdependent journey slices (`landing/planner`, `run/results`, optional evidence, `shell/accessibility/performance`, `evidence/docs`) because the shared shell, canvas renderer, and responsive rules affected multiple screens atomically. Screenshot evidence is nevertheless captured per individual state and width.

Deployment steps for Riyansh — unchanged and still not performed by Devin:

1. Review and merge the final PR.
2. In Vercel choose **Add New… → Project**, import `Riyu-D1/cold-snap-helper`, use framework preset **Other**, repository root as root directory, and leave build/output/install empty.
3. Deploy, then verify `/`, `/static/index.html`, `/static/js/ui/dayfive.js`, `/static/js/data/dec2022-archive.js`, `/static/js/data/warm-spaces.js`, and `/api/ukhsa` logged out.
4. On a phone, load once online, run the bundled journey, print one page, then airplane-mode reload.
5. Follow the complete click-by-click runbook and rollback steps in `docs/DEPLOY.md`.

Final known limits:

- Taste gate ended `OPEN 22`, not PASS, for the documented structural/product-fit reasons above.
- Manual OS-level reduced-motion verification remains unperformed; automated reduced-motion browser coverage passes.
- Optional UKHSA remains dependent on deployment providing `/api/ukhsa`; static-only mirrors show the designed fallback.
- Live-mode content is time-dependent and intentionally not part of the offline judging path.


### Final review round, 14 Dec 2026

Devin Review on commit `a748bbc` found one security issue and five bugs. All six were real, fixed in separate commits, triaged as resolved, and posted back to the PR:

1. Postcode fallback submission could expose the entered postcode in the URL if modules failed. The postcode input is no longer a successful native form control, so native fallback submission cannot include it; the direct-browser-fetch promise is preserved.
2. Applying the weakest-link suggestion refreshed the plan readout before synchronizing the changed base controls. The summary now refreshes after form synchronization; the verified default case reads `09:00 call`, not stale `09:00 text`.
3. The December 2022 zero line was positioned against the whole card instead of the plot. It now lives in the plot coordinate system at 30% of the −6°C to 14°C scale; 13 December's +0.7°C high verifies above freezing.
4. Large text at 1024×768 could clip the street summary inside a fixed-height hero. Large-text mode now lets the hero expand and scroll.
5. The tablet density media query removed the landing header clearance. It now preserves the fixed-nav padding, and follow-up compression keeps the normal 1024×768 state summary visible inside the first screen.
6. Escalation crossing midnight was omitted from the 24-hour plan timeline. Hours now wrap onto the repeating daily timeline; a 20:00 check with 6h delay shows the expected 02:00/08:00/14:00 escalation steps.

A visual pass after those fixes also removed overlapping mobile replay marker labels; the adjacent archive key already carries the same dates.


### Second review round, 14 Dec 2026

The fresh review of commit `726f148` found three follow-on bugs, all caused or exposed by the first round's fixes. All three were fixed in separate commits and triaged as resolved:

1. Dense tablet widths could still clip the street summary because the hero had a fixed `100svh` height. The fixed height was removed; the section keeps `min-height: 100svh` for the intended one-screen composition when content fits, but can expand rather than clip when it does not.
2. An escalation step landing on a scheduled check hour was visually swallowed because translucent escalation paint replaced solid check paint. Overlaps now keep the solid check colour, add a dark escalation stripe, and expose a combined tooltip such as `17:00 · escalation step + scheduled check`.
3. Moving the zero line inside the replay plot shifted the mobile `nth-child` date-selection rhythm. The zero line is now after the date columns in DOM order, and narrow screens use only evenly spaced date labels (`05/09/13/17/21/25`); the archive key still carries the exact coldest/thaw/Day Five dates.


The final 48-capture set, Devpost thumbnail, claims audit, and verification table were regenerated again after this second review round.


### Focused GUI regression after review round 2, 14 Dec 2026

The testing agent reran the six focused browser checks against commit `f4bae02` with recording `/home/ubuntu/screencasts/rec-regression-f4bae02/rec-regression-f4bae02-edited.mp4`. Passed: 1024×768 landing clearance and DAY 0 summary; large-text scrolling without silent clipping; replay zero-line plausibility; overnight escalation at 02:00; combined check/escalation display at 17:00; weakest-link readout synchronization; offline reload and narrow mobile sanity. It also confirmed the December 2022 replay end-to-end with OFFICIAL provenance and zero observed console errors.

It found one cosmetic defect: at 1024×768 in large-text mode, the huge dotted delta numeral could overlap its caption. Fixed by adding glyph-overhang padding to `.delta-number`; a browser recheck shows clear separation. Evidence screenshots remain in `/home/ubuntu/screenshots/` and the regression recording path above.
