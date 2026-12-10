# Assumptions and sources — Day Five simulation

**This is a planning stress test, not a prediction about any person, household, postcode, or street.** It does not predict illness, death, ambulance demand, or what will happen to a real resident.

The model reports only whether a fictional household **needs a visit** and whether it is **still unvisited**. Every behavioural parameter below is either tied to a checkable source or explicitly labelled an assumption. The exact household traits, contact failures, escalation failures, and visit capacity are assumptions because no household-level ground truth exists for this street-level planning task.

## What is not modelled

- Individual health outcomes, illness, injury, or death.
- Real addresses or real vulnerable people.
- Ambulance dispatch, gritting, shelter allocation, council triage, or emergency-service capacity.
- Real messaging, automated calls, or contact with vulnerable people.
- Clinical risk, medication, care plans, heating systems in detail, or indoor temperature measurement.
- Calibration against household-level outcomes; December 2022 is a weather replay only.

## Parameters mirrored from `static/js/sim/params.js`

| Parameter | Value | Basis | Note / source |
|---|---:|---|---|
| Lag-kernel peak shape | mortality peaks around 5 days after cold weather and remains elevated for up to 9 days | source | [UKHSA publishes first Cold Mortality Report](https://www.gov.uk/government/news/ukhsa-publishes-first-cold-mortality-report). Used for timing shape only. |
| Cold mortality population context | 2,788 deaths, England winter 2024–25, 95% CI 2,149–3,438 | source | [UKHSA cold mortality monitoring report](https://www.gov.uk/government/statistics/cold-mortality-monitoring-report-england-winter-2024-to-2025/cold-mortality-monitoring-report-winter-2024-to-2025). Population-level context only. |
| Lag-kernel weights, days 0–10 | 0.01, 0.02, 0.04, 0.08, 0.16, 0.24, 0.20, 0.12, 0.07, 0.04, 0.02 | assumption | Normalised to 1 and peaks on lag day 5. Exact weights are not observed household-level evidence. |
| Cold threshold | 2°C daily minimum | assumption | Simple planning threshold below which exposure accumulates; not a clinical threshold. |
| Exposure vulnerability base | 0.55 | assumption | Baseline household exposure sensitivity. |
| Exposure vulnerability scale | 0.75 per unit vulnerability | assumption | Linear vulnerability effect; no household dose-response source exists at this granularity. |
| Base need hazard | 0.022 per cold degree-day | assumption | Chosen so severe freeze produces a substantial minority of need episodes while mild weather produces near-zero need. |
| Maximum need probability | 0.75 | assumption | Cap preventing implausible certainty in extreme weather. |
| Missed reply probability | 0.17 per text | assumption | Text unseen or unanswered. |
| Call missed-reply multiplier | 0.75 | assumption | Calls slightly more likely to be answered than texts. |
| Dead battery probability | 0.07 per phone attempt | assumption | Flat battery, power loss, or phone switched off. |
| Phone reliability effect | 0.55 | assumption | Household phone reliability scales phone failures. |
| Unavailable neighbour probability | 0.22 per knock | assumption | Neighbour away, asleep, ill, or unable to help. |
| Neighbour support effect | 0.55 | assumption | Stronger support reduces neighbour unavailability. |
| Delayed escalation probability | 0.12 per escalation chain | assumption | Someone intends to escalate but acts late. |
| Delayed escalation extra time | 6 hours | assumption | Fixed explainable delay. |
| Arrange-visit delay | 1 hour | assumption | Minimum time from concern confirmed to visit request. |
| Default visit capacity | 3 visits/day | assumption | Unpaid neighbour/family capacity for one small street. |
| Visit duration | 1.5 hours | assumption | Travel plus check-in time for queue spacing. |
| First routine visit slot | 09:00 | assumption | Emergencies are not modelled. |
| Thaw definition | daily minimum ≥1°C after coldest day | assumption | Plain-English thaw marker. |
| Continue-until default | day 10 | assumption | Covers lagged peak and following tail in bundled scenario. |
| Vulnerability weights | base 0.18; lives alone 0.14; mobility limited 0.12; poor insulation 0.13; unreliable heating 0.14; age 75–84 0.10; age 85+ 0.18; latent scale 0.21 | assumption | Transparent additive fictional-household score, not a clinical risk score. |
| Street trait rates | opted in 0.86; lives alone 0.34; mobility limited 0.27; poor insulation 0.32; unreliable heating 0.22; age 75–84 0.36; age 85+ 0.16 | assumption | Fictional SAMPLE composition; not a census claim. |

## Honesty notes

- The A/B difference is partly built into these assumptions: if contact stops at the thaw and need peaks later, some late need cannot be found. The product frames this as a stress test that makes the lag visible, not proof of what will happen.
- Exact failure probabilities are planning assumptions, not measured statistics.
- Weather in the bundled journey is SAMPLE weather and is never presented as a forecast.
- If parameters are changed after seeing results, the reason and re-run numbers must be recorded in `docs/REPLAY.md` once replay mode exists.
