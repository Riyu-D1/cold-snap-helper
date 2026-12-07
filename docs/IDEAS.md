# Ideas — ranked, scored, and the recommended pick

Researched 7 Dec 2026, from the judges profile (JUDGES.md), the crowded-space map
(LANDSCAPE.md), and the data-source check (RESEARCH.md). **This is research for a
decision, not a pivot** — the built scaffold stays as-is until Riyansh chooses.

**Baseline: Cold Snap Helper as-is — Creativity 3 / Works 5 / Explain 4 = 12/15.**
Its problem is not quality, it's category: judged next to other postcode weather
dashboards and checklists (crowded #1 + #5), its creativity score is capped no
matter how polished it gets. Every idea below escapes that comparison set while
protecting the "Works 5" — with coursework due 11 and 18 Dec, a broken ambitious
build is the likeliest way to lose.

**Data verified free/no-key** (used across ideas below):

- **postcodes.io** — coordinates + `admin_district` (council), region, ward.
  https://bytetools.bytevancer.com/public-apis/geolocation/postcodes-io-api
- **Open-Meteo** — hourly temp, dewpoint, apparent temp, soil/surface temperature,
  daily sunrise/sunset. https://open-meteo.com/en/docs/gem-api
- **UKHSA dashboard API** — no authentication; cold-health alert metric
  `cold-alert_headline_matrixNumber`, season 1 Nov–31 Mar, England regions.
  https://ukhsa-dashboard.data.gov.uk/access-our-data/getting-started
- **Environment Agency flood-monitoring API** — no key/registration, Open
  Government Licence, **England only**, lat/long/dist filtering.
  https://www.api.gov.uk/ea/flood-monitoring/
- **Met Office severe-weather warnings RSS** — free, regional feeds; terms require
  attribution + link back. https://weather.metoffice.gov.uk/guides/rss
- **UKHSA evidence hook** — 2,544 cold-associated deaths across 3 episodes, winter
  2024–25; mortality peaks ~5 days after cold weather, elevated up to 9 days.
  https://www.wired-gov.net/wg/news.nsf/articles/UKHSA+publishes+first+Cold+Mortality+Report+18022026121500
  ⚠️ One secondary source claims this figure was later corrected — re-check the
  current UKHSA number before putting it in the submission. That checking instinct
  is exactly what judge Sachin Gurjar rewards.

---

## Ranked ideas

### 1. "Day Five" — the cold snap ends, the danger doesn't *(evolution of Cold Snap Helper)*

**Pitch:** Everyone stops checking on grandma when the snow melts — but UKHSA data
says cold deaths peak ~5 days *after* the cold, so Day Five turns a postcode
forecast into a 9-day check-in calendar that starts when the freeze ends.
**Named user:** an adult child / neighbour checking on an older relative living alone.
**Why this panel:** Creativity literally rewards "a fun twist on a simple idea" —
the timing inversion is the twist, and nobody else will have it. Sachin: real
UKHSA mortality-lag evidence, honestly labelled (population risk, not personal
prediction). Subash: one named user, one quantified problem (2,544 deaths), crisp
one-line pitch. Student judges: "check on your gran" is relatable, and the
printable fridge calendar is a tangible artefact, not another dashboard.
**30-sec demo:** Inverness postcode → cold episode highlighted → calendar animates
*past* the thaw, risk bar rising to a Day-5 peak → "Print this for her fridge" →
one-page calendar with check-in days, escalation steps (no reply → call → visit →
999), and thaw-week flood warning if EA data flags one.
**Data:** postcodes.io + Open-Meteo (existing scaffold) + UKHSA cold-alert API +
EA flood API for the thaw tail. All verified above.
**Build:** MVP = reframe risk engine into episode detection + Day 0–9 timeline +
printable calendar + no-reply escalation ladder (from idea 7). Cut: accounts,
reminders, SMS. ~3–4 evenings; scaffold, tests, severe-sample mode all survive.
**Biggest risk:** judges read it as "checklist with extra steps" if the demo leads
with the forecast instead of the Day-5 reveal. Mitigation: demo starts at the thaw.
**Scores: Creativity 5 / Works 5 / Explain 5 = 15**

### 2. "Three Nights Below Zero" — SWEP trigger checker *(genuinely different, reuses plumbing)*

**Pitch:** Councils must open emergency beds for rough sleepers when it's forecast
≤0°C for three consecutive nights (SWEP) — this tells outreach volunteers and
passers-by whether tonight is likely a SWEP night in their council area, and
exactly what to do.
**Named user:** street-outreach volunteer / member of the public who's seen
someone sleeping rough.
**Why this panel:** whitespace nobody else will touch; a real, little-known
protocol with a hard numeric trigger = verifiable applied data (Sachin) and a
named user with real pain (Subash). Honest labelling built in: "the council
decides — this predicts the trigger, it doesn't confirm beds."
**30-sec demo:** postcode → council named (postcodes.io `admin_district`) →
three-night forecast vs the 0°C line → "SWEP likely triggered Thursday" →
StreetLink report script pre-filled with what outreach teams need.
**Data:** Open-Meteo nightly minima + postcodes.io council lookup. SWEP trigger and
StreetLink (0300 500 0914) verified:
https://www.havant.gov.uk/emergency-advice/advice-rough-sleepers and
https://www.cambridge.gov.uk/cold-weather-support-for-homeless-people
(trigger varies slightly by council — some activate earlier; label that).
**Build:** MVP = trigger logic + council name + action script. Cut: bed
availability (no open data — claiming it would be fake data), maps. ~3 evenings,
less scaffold reuse than Day Five.
**Biggest risk:** sensitivity — must not look like gamifying homelessness; tone
and "council decides" honesty carry it. Useless-feeling in a mild demo week
without sample mode.
**Scores: 5 / 4 / 5 = 14**

### 3. "105" — power-cut plan for electricity-dependent medical equipment *(evolution, new audience)*

**Pitch:** For households running oxygen concentrators, dialysis/feeding pumps or
refrigerated medicine, a power cut is a countdown — 105 builds your hour-by-hour
blackout card: battery runtime, Priority Services Register eligibility, who to
call at hour 0, 2, 6.
**Named user:** a carer for someone on home medical equipment (or the patient).
**Why this panel:** the most "real problem, real user" idea here (Subash); PSR/105
is genuine UK-specific knowledge most entrants won't have (Sachin: concrete,
verifiable, not a chatbot wrapper). PSR eligibility incl. refrigerated medicine
and free 105 verified:
https://www.redcross.org.uk/get-help/prepare-for-emergencies/power-cut and
https://customer.nationalgrid.co.uk/advice-and-guidance/priority-services/priority-services-faqs
**30-sec demo:** pick "oxygen concentrator, 2-hour battery" → timeline shows when
to escalate → printable card with 105, PSR status, decision points.
**Data:** structured guidance + Open-Meteo storm/freeze context. ⚠️ Live power-cut
data is regional only (UK Power Networks open data, London/SE/East) and key-free
API access could not be verified; cut from MVP or label coverage honestly.
**Build:** MVP = equipment picker + runtime calculator + printable card + PSR
checker. Cut: live outage map. ~4 evenings; medical-advice disclaimers need care.
**Biggest risk:** drifting into medical advice — every output defers to healthcare
provider / network operator. Least "fun" for 8 student judges.
**Scores: 5 / 4 / 5 = 14** (below SWEP on build/disclaimer risk)

### 4. "Grit or Close?" — the school caretaker's 5:30am decision *(evolution, workforce angle)*

**Pitch:** At 5:30am a school caretaker decides whether 1,000 kids slip on ice —
combines overnight dewpoint, surface temperature and sunrise into a grit/no-grit
call, salt quantity in kg, and a ready-to-send parent message.
**Named user:** school site manager/caretaker (the most invisible person in every
student's life).
**Why this panel:** student judges *live* the school-closure decision — instant
relatability and humour. Real physics: frost forms when surface temp hits
dewpoint; spread rates published (10 g/m² at 0 to −2°C, 20 below −2, 40 for snow —
https://findonparishcouncil.gov.uk/media/18284/agenda-item-26114-winter-useful-information-pack-09-2026.pdf).
Sachin: non-obvious data join (dewpoint + surface temp + sunrise from Open-Meteo).
**30-sec demo:** postcode + playground area → "Hoar frost likely 06:40, grit by
06:00, 18 kg" → parent text generated.
**Data:** Open-Meteo hourly dewpoint/surface temp/sunrise + postcodes.io.
**Build:** MVP = frost-window calc + salt maths + message generator. ~3 evenings,
high scaffold reuse.
**Biggest risk:** reads as novelty/toy to the two adult judges unless pitched as
slip-injury prevention for a named workforce.
**Scores: 4 / 5 / 4 = 13**

### 5. "Stopcock!" — rehearse your house's worst winter morning *(genuinely different, playable)*

**Pitch:** Most people don't know what to do if a pipe bursts and the average
frozen-pipe claim is ~£35k — a 3-minute interactive rehearsal: find your stopcock,
thaw the condensate pipe, spot CO warning signs, before the real freeze.
**Named user:** first-time renter/homeowner (or a teenager home alone when it happens).
**Why this panel:** the fun/playable entry student judges remember; quantified
problem for Subash (Aviva: 59% of frozen-pipe claims in December, average £35,136
— https://www.aviva.com/newsroom/news-and-research-overview/news-releases/2026/11/the-big-chill-homeowners-warned-to-act-as-frozen-pipe-claims-spike-in-december/;
CO ~30 accidental deaths/yr England & Wales, ~4,000 A&E attendances —
https://www.gov.uk/government/news/reduce-the-risk-of-carbon-monoxide-poisoning-over-winter).
Ends with a printable under-sink card with *your* stopcock location filled in.
**30-sec demo:** timer starts, water rising in the illustrated kitchen, click the
right cupboard → card prints.
**Data:** almost none needed (a feature — nothing to break); optional Open-Meteo
freeze trigger: "rehearse tonight, −3°C Thursday."
**Build:** MVP = one house scene, three branching scenarios, printable card. Cut:
multiple house types, leaderboard. ~4–5 evenings — illustration/interaction polish
is the time sink, all new code.
**Biggest risk:** scope creep into a charming-but-shallow game; zero data story
for Sachin.
**Scores: 5 / 4 / 4 = 13**

### 6. "Night Shift: Winter Control Room" — playable decision sim *(genuinely different)*

**Pitch:** You're the duty officer for one freezing night, seeded with tonight's
real forecast: spend a limited grit/salt/crew budget across school routes, SWEP
beds and burst-pipe calls, and live with the morning headlines.
**Named user:** the player (students).
**Why this panel:** highest raw creativity/fun for the 8 student judges;
real-forecast seeding is an honest-data touch. But Subash will ask "who is this
*for*?" and the answer is weak; sims are where "does it work" goes to die.
**30-sec demo:** real tonight forecast loads → three decisions → newspaper front page.
**Data:** Open-Meteo + postcodes.io only.
**Build:** MVP = 5 decisions, budget, outcome screen. ~5+ evenings to be good;
2 to be mediocre.
**Biggest risk:** broken/unbalanced sim in the demo — fatal on criterion 2, and
build time collides with the 18 Dec deadline.
**Scores: 5 / 3 / 4 = 12**

### 7. "The No-Reply Ladder" — escalation check-in designer *(genuinely different, offline-first)*

**Pitch:** Most check-in apps nag daily and get ignored — this designs an
escalation ladder that only escalates on *silence*: text → call → neighbour →
visit → 999, with false-alarm handling and printable window cards for people with
no smartphone.
**Named user:** neighbour/family member checking on someone living alone.
**Why this panel:** genuinely thoughtful user insight (false alarms kill check-in
systems) — Subash territory; offline/printable angle is whitespace. Standalone it
overlaps crowded #6 (neighbour check-in CRUD) in first impression.
**30-sec demo:** build a ladder for "Mrs Patel, no smartphone" → printable
green/red window cards + scripts for each rung.
**Data:** none required; optional UKHSA alert to tighten the ladder during
cold-health alerts.
**Build:** MVP = ladder builder + printables. ~2–3 evenings, very safe.
**Biggest risk:** perceived as CRUD with better copy. **Best used as a component
inside Day Five**, where the timing insight gives it a reason to exist.
**Scores: 4 / 5 / 4 = 13 standalone; higher merged**

### 8. "Fridge Door" — 999 handover / ICE card generator *(genuinely different, safe)*

**Pitch:** Paramedics look on the fridge — generate a large-print card with
conditions, medication, allergies and next of kin, formatted as the handover a
first responder actually needs.
**Named user:** older person living alone; secondary user the attending crew.
**Why this panel:** clear user, works perfectly, explains itself — but it's a
form-to-printable, close to crowded #5, creativity low. Indoor-cold hook: health
effects start ~18°C indoors
(https://researchportal.ukhsa.gov.uk/p/en/research-outputs/minimum-indoor-temperature-threshold-recommendations-for-english-).
**30-sec demo:** fill 6 fields → large-print card.
**Data:** none. **Build:** 1–2 evenings.
**Risk:** forgettable; medical data must be print-and-forget, no backend — say so.
**Scores: 3 / 5 / 4 = 12** — no better than baseline; fallback only if coursework
eats everything.

*Also considered and cut: "Silent House" CO/condensate diagnostic flowchart
(4/4/4, overlaps Stopcock!); defibrillator/pharmacy finder via OpenStreetMap
Overpass (verified key-free: https://bytetools.bytevancer.com/public-apis/transport/overpass-api)
— but it's crowded #3 with a different pin.*

---

## Recommendation: build **Day Five** (idea 1, absorbing idea 7's escalation ladder)

- **vs keeping Cold Snap Helper with twists:** adding UKHSA alerts/flood data to
  the current framing buys maybe Creativity 3→3.5. The Day Five reframe changes
  the category — from "weather dashboard" to "the check-in calendar for the week
  after" — while keeping the working scaffold, tests, postcode engine and
  severe-sample mode. Switching cost: new headline screen, episode/timeline logic,
  print layout ≈ 3–4 evenings, schedulable *after* 11 Dec with a hard stop before
  the 18 Dec coursework crunch, leaving 19–20 Dec for demo video and write-up only.
- **vs SWEP / 105 (the other 14s):** more original in topic but start colder — new
  framing, new copy, new risk surface (homelessness sensitivity; medical-advice
  disclaimers) — and both demo worse in a mild week. Day Five's demo moment (risk
  rising *after* the thaw) is the single most memorable 30 seconds available, and
  memorability across 10 judges is what wins a no-weights, three-criterion panel.
- **vs Stopcock! / Night Shift:** more fun for student judges, but they spend the
  scarcest resource — evenings before 18 Dec — on new interaction code, and give
  Sachin/Subash the least. Day Five gives every judge something: twist
  (creativity), working scaffold (works), one-sentence pitch with a UKHSA number
  (explain).
- **Recruiting angle:** Day Five reads as a project Hackstead could adopt
  (open-source contributor prize) — maintainable, data-honest, obviously
  extensible (SMS reminders, council partnerships) without being unfinished.

**Pitch line:** "Cold Snap Helper told you a freeze was coming. Day Five tells you
when to check on someone after it — because that's when the risk actually peaks."
State explicitly what was built vs tools/AI used, label the mortality stat as
population-level UKHSA evidence (re-verified at submission), and label England-only
data (UKHSA alerts, EA floods) as England-only. That honesty is a feature with
this panel, not a caveat.

**Decision needed from Riyansh:** adopt Day Five as the headline framing (keeping
the scaffold), or keep Cold Snap Helper as-is with the RESEARCH.md steals. Nothing
in the built project changes until he decides.
