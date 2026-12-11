# Devpost screenshot gallery

Captured with `node tools/capture-screenshots.mjs` after the redesign. Every screen is captured at both desktop width (1440×1000) and phone width (400×844); filenames end in `-desktop` or `-mobile`. Each image makes one argument.

| Screen | Desktop | Mobile | Argument |
|---|---|---|---|
| Hero street | `docs/screenshots/01-hero-desktop.jpg` | `docs/screenshots/01-hero-mobile.jpg` | The product opens with the line, the resident, the seeded-freeze scale, and one clear action. |
| Plan builder | `docs/screenshots/02-plan-builder-desktop.jpg` | `docs/screenshots/02-plan-builder-mobile.jpg` | The plan is a small set of plain-English choices a neighbour or volunteer organiser could actually make. |
| Simulation running | `docs/screenshots/03-simulation-run-desktop.jpg` | `docs/screenshots/03-simulation-run-mobile.jpg` | The count-up makes the 1,000-run stress test legible without hiding the waiting state. |
| Results and paired streets | `docs/screenshots/04-results-ab-streets-desktop.jpg` | `docs/screenshots/04-results-ab-streets-mobile.jpg` | Stop-at-thaw and continue-to-Day-Five streets diverge under the same seeded freeze. |
| Paired A/B delta | `docs/screenshots/05-paired-ab-delta-desktop.jpg` | `docs/screenshots/05-paired-ab-delta-mobile.jpg` | The large reliability delta is the result, with paired-seed provenance beside it. |
| Day Five street | `docs/screenshots/06-day-five-street-desktop.jpg` | `docs/screenshots/06-day-five-street-mobile.jpg` | The street is a legible state machine: amber checked windows, Nothing-red still-unvisited windows, frost, and text equivalents. |
| Failure modes | `docs/screenshots/07-failure-weakest-link-desktop.jpg` | `docs/screenshots/07-failure-weakest-link-mobile.jpg` | Failure modes are ranked as a mono list with hairlines instead of chartjunk. |
| Weakest-link delta | `docs/screenshots/08-weakest-link-delta-desktop.jpg` | `docs/screenshots/08-weakest-link-delta-mobile.jpg` | One transparent suggested change is applied and re-run; even a small improvement is shown honestly. |
| December 2022 replay | `docs/screenshots/09-december-2022-replay-desktop.jpg` | `docs/screenshots/09-december-2022-replay-mobile.jpg` | The same street is stress-tested through bundled ERA5 weather with reconstructed-weather and modelled-household labels. |
| Honesty panel | `docs/screenshots/10-honesty-panel-desktop.jpg` | `docs/screenshots/10-honesty-panel-mobile.jpg` | “How do we know?” states the planning-stress-test boundary plainly. |
| Live postcode context | `docs/screenshots/11-live-postcode-context-desktop.jpg` | `docs/screenshots/11-live-postcode-context-mobile.jpg` | Optional live weather, temperatures, UKHSA status, and warm spaces are additive, labelled, and never required offline. |
| Large text | `docs/screenshots/12-large-text-desktop.jpg` | `docs/screenshots/12-large-text-mobile.jpg` | Persisted large-text mode keeps the journey usable. |
| Print calendar | `docs/screenshots/13-print-fridge-calendar-desktop.jpg` | `docs/screenshots/13-print-fridge-calendar-mobile.jpg` | The fridge calendar is a one-page black-and-white instrument panel with blanks, day numbers, escalation ladder, and provenance. |

`docs/screenshots/12-devpost-thumbnail.jpg` is the regenerated 1280×720 thumbnail candidate. It is generated from the redesigned street evidence by `python3 tools/make-thumbnail.py`.

`docs/screenshots/before-redesign/` preserves a small pre-redesign comparison set from merged `main` for the redesign evidence in `docs/PROGRESS.md`; it is not part of the current gallery.

The screenshots are evidence of states, not substitutes for the tests. Test evidence is in `docs/PROGRESS.md`.
