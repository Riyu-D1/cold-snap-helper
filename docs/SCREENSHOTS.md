# Devpost screenshot evidence

The current gallery is the rebuilt interface captured with `node tools/visual-capture.mjs docs/screenshots/rebuild-after`. Twelve journey states are captured at four widths: 1440px, 1024px, 768px and 390px. Files follow `NN-state-WIDTHpx.png`.

| State | What it must prove |
|---|---|
| `01-landing` | Headline, street, one action, dot-matrix scale, and Mrs A are understandable immediately. |
| `02-planner` | The plan builder is an operational instrument, with the run action visible rather than buried. |
| `03-plan-feedback` | Editing the plan visibly changes the plaintext feedback/readout before simulation. |
| `04-running` | The 1,000-freeze count and the freezing street are synchronized; Skip is available; no spinner. |
| `05-results` | One enormous reliability number and one plain sentence carry the product alone. |
| `06-paired-streets` | Stop-at-thaw and continue-to-Day-Five streets visibly diverge after the thaw. |
| `07-failure-modes` | Failure modes are ranked operationally, with one honest weakest-link rerun action. |
| `08-live` | Live mode explains direct browser fetching and labels additive context without becoming required. |
| `09-replay` | December 2022 is a bounded historical replay with an evidentiary weather trace. |
| `10-honesty` | Provenance, assumptions, ethics and non-prediction boundaries are explicit. |
| `11-large-text` | Large-text mode remains usable and aligned. |
| `12-print` | The fridge calendar is a designed one-page artifact with blanks and escalation, not an afterthought. |

The pre-rebuild comparison set is preserved in `docs/screenshots/rebuild-before/`; it is evidence for the critique in `docs/PROGRESS.md`, not part of the submission gallery.

`docs/screenshots/12-devpost-thumbnail.jpg` is the regenerated 1280×720 thumbnail candidate. It is composed from the new hero street by `python3 tools/make-thumbnail.py`.

The older root-level JPEG gallery was removed because it no longer represented the rebuilt interface.

Screenshots are evidence of states, not substitutes for tests. Test evidence is in `docs/PROGRESS.md`.
