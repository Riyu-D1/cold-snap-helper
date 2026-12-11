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
loadToStreetMs 130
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
