# Build progress — Day Five: The Street That Freezes

This file is the session memory. It is updated after every chunk so a fresh session can resume without user input.

## Current state

- Current chunk: 3 — live postcode context with graceful fallbacks.
- Branch: `devin/dayfive-full-build`.
- App status: offline core complete and tested on desktop GUI plus automated 360px offline smoke test.
- Next action: implement chunk 3 exactly from `docs/DEVIN-BRIEFS.md`.

## Process decisions

- The user explicitly directed one continuous autonomous build in a single session, so chunks are committed sequentially on one integration branch rather than paused for seven separate review cycles. This deviates from the original one-branch-per-chunk process but preserves chunk-sized commits, acceptance tests, and PROGRESS updates. Decision recorded 10 Dec 2026.
- Main must always run. No chunk is considered complete until its acceptance tests pass.
- Node is available on this VM at `~/.nvm/versions/node/v24.22.3/bin/node` but not on the default PATH; commands below use an exported PATH prefix.

## Chunk tracker

| Chunk | Status | Evidence |
|---|---|---|
| 1 engine | Complete | `node --test tests-js/`: 10/10 pass; `node tools/sim-summary.mjs --runs 1000`: coldest day 2 (2026-12-16), thaw day 4 (2026-12-18), peak-need day 8 (2026-12-22), Day Five marker day 7; stop-at-thaw highlighted still-unvisited 40.4%, continue-to-Day-Five 6.7%; runtime 169.1 ms for both policies |
| 2 street UI/offline core | Complete | `node --test tests-js/`: 16/16 pass; `node tools/ui-smoke.mjs`: PASS at 360px, no horizontal scroll, zero external resources, full offline journey after network emulation offline, 2 A/B rows, 12 timeline days, 12 print rows; GUI manually inspected in Chrome; load-to-street 41 ms in smoke test; JS payload about 56 KB transferred |
| 3 live context | Pending | — |
| 4 replay + honesty panel | Pending | — |
| 5 design/accessibility | Pending | — |
| 6 hardening/deploy prep | Pending | — |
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

## Decisions made

- Node 24/22 do not treat a bare directory argument as a test entry in this repo layout. Added `tests-js/index.js` importing the test modules so the brief's exact command `node --test tests-js/` runs successfully.
- Installed Node 22.24.0 through the pre-existing nvm installation because the VM default PATH had no node binary. This is environment tooling, not a project dependency.
- `rngStream.next()` now uses an explicit sequence counter; the first implementation accidentally reused sequence key 0. This changed generated street traits and simulation counts before any UI depended on them.
- The UI always runs both paired policies for comparison; the stop/continue radio chooses which result drives the representative street and fridge calendar.
- A fixed provenance dock keeps the SAMPLE badge visible while scrolling. A module-loading fallback message remains if JavaScript modules cannot load.
- Timeline wording uses “modelled needs so far” because demand is cumulative need onset, while “still unvisited” is the unresolved subset.

## Data/source issues and fallbacks

- None encountered yet.

## Not done / suggested

- Nothing parked yet.

## Resume instructions

Read `README.md`, `docs/DECISION.md`, `docs/IDEA.md`, `docs/DEVIN-BRIEFS.md`, then this file. Continue with the first pending/incomplete chunk in the tracker. Use `PATH="$HOME/.nvm/versions/node/v24.22.3/bin:$PATH"` before Node commands.
