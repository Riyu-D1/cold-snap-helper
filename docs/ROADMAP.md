# Roadmap — highest-leverage next steps, in priority order

Written 7 Dec 2026, from JUDGES.md, LANDSCAPE.md, IDEAS.md, RESEARCH.md and
DEMO.md. Constraints: solo builder, evening-sized chunks, coursework due
**Fri 11 Dec** (Reverse Engineering) and **Fri 18 Dec** (Biodiversity) take
priority; submission deadline **Sun 20 Dec 22:00 London**. Judging: Creativity /
Does it work? / How well you explain it — no weights.

## 0. Decision first (Riyansh, ~5 minutes)

**Adopt the "Day Five" framing or keep Cold Snap Helper as-is?** (IDEAS.md.)
Day Five keeps the scaffold and changes the headline: from "weather dashboard" to
"the 9-day check-in calendar that starts when the freeze ends", built on the
UKHSA finding that cold-associated mortality peaks ~5 days after the cold. Scored
15/15 vs 12/15 baseline in research. Nothing is rebuilt until this is decided —
but everything below is ordered so the top items help either way.

## 1. Deploy the live demo (needs Riyansh's go-ahead on host)

"Does it work?" is a third of the score, and most judges will click the live link
cold — anything requiring sign-up or setup scores zero with half the panel.
`render.yaml` is ready; deploy is deliberately not started until the host is
approved. Judge-proofing once live: no login, pre-filled example postcodes
(Barnet LOW / Inverness HIGH), severe-sample mode one click away, warm the
free-tier instance before judging so cold starts don't look like breakage.

## 2. The reframe + steals (3–4 evenings, after 11 Dec, hard stop before 18 Dec)

If Day Five is adopted, in order:
1. Episode detection + Day 0–9 timeline in the risk engine; headline screen leads
   with the post-thaw risk peak, not the forecast.
2. Printable fridge calendar with timed check-in prompts (coldest day, +2, +5)
   and the no-reply escalation ladder (text → call → neighbour → visit → 999).
3. "Who is this for?" step (me / elderly relative / vulnerable neighbour) changing
   checklist wording.
4. Thaw-day burst-pipe warning from existing forecast data ("know where your
   stopcock is").
5. Signpost card on HIGH risk: Warm Welcome finder link, Priority Services
   Register, call 105, Cold Weather Payment. Static links only.

If Cold Snap Helper stays as-is, do 3–5 plus copy-as-text WhatsApp/SMS summary —
same evenings, smaller creativity gain.

## 3. Second data sources (each ≤1 evening, all free/no-key — RESEARCH.md)

In order: **Met Office warnings RSS banner** (official, highest credibility;
register for Weather DataHub NSWWS API in parallel, swap in if key arrives) →
**UKHSA cold-health alert by region** (England-only, label it) → **EA flood
warnings within 10 km** (England-only; the thaw tail Day Five wants) → free wins:
sunrise/sunset in the plan, "call 105" line, NHS-aligned checklist wording.
Explicitly skip gritting data, outage ingestion, school closures, Darwin,
DataPoint — and say so in the submission. Honest scoping scores with this panel.

## 4. Demo video + submission (19–20 Dec only; rough cut earlier)

Follow DEMO.md: ~4:00 video, app on screen in first 10 seconds, live data first
(Barnet LOW → Inverness HIGH contrast), labelled severe sample second, printable
plan as the emotional payoff, honest tools-vs-hand-written disclosure. Record a
rough one-take as soon as the core flow is final and upload early; submit a
complete Devpost draft well before 20 Dec 22:00, then improve. Re-verify the
UKHSA 2,544 figure at submission time before quoting it.

## 5. Repo as a recruiting artefact

One prize is joining a Hackstead open-source project, and the organisers are the
judges. Keep the repo clean and legible: README with one-sentence pitch, live
link, screenshot, how to run, data sources, disclosure; these docs; plausible
"what's next" (SMS reminders, council partnerships). Signal "build with us"
without overselling.

## Schedule sketch

| When | Focus |
|---|---|
| 7–11 Dec evenings | Coursework first. Hackstead: deploy decision + live link only. |
| 12–13 Dec weekend | Day Five reframe core (timeline + printable calendar), or steals 3–5. |
| 14–17 Dec evenings | Data sources 1–3, polish, rough demo one-take. Hard stop as 18 Dec coursework lands. |
| 19–20 Dec | Demo video final, Devpost description, submit early, then improve. |
