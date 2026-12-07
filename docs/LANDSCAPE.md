# Landscape — what everyone else will build

Checked 7 Dec 2026. Purpose: map the crowded space so Cold Snap Helper doesn't
read as "another one of those" in the first 20 seconds of judging.

## What the Devpost page establishes

From https://hackstead.devpost.com/ (fetched 7 Dec 2026):

- Student-led, explicitly **for teenagers of all skill levels**, including
  first-time coders. 14 days, website or mobile app, solo or team.
- Submission: working link, public code link, 3–5 minute demo video, description
  stating what tools/AI were used and what the entrant wrote themselves.
- Judging, in the page's own words:
  - **Creativity:** "How original or surprising is the idea? A fun twist on a
    simple idea counts…"
  - **Does it work?** "A small project that works beats a big one that's broken."
  - **How well you explain it:** clear demo and description, including AI/tool
    disclosure.
- Prizes listed as **$2,930+**: 1st $400 cash + Arcway Pro + SigIQ.ai access;
  2nd $100; 3rd $30; plus a Hackstead open-source contributor invitation, a Thin
  Air flight named after a project, and free .xyz domains for up to 150 submitting
  teams. (Earlier reading said $2,830+ / 1st $300 — re-check the live page before
  quoting prizes in the submission.)
- No project gallery or submitted projects visible on day 2; participants page
  behind login. Third-party trackers put sign-ups at **80 on 6 Dec** and
  **94–95 on 7 Dec 2026** — treat "roughly 95 registered, likely far fewer
  submitting" as the working scale, not a verified Devpost figure.

**Implication:** beginner-friendly, AI-tools-allowed, small-field teen hackathon.
Expect many entries built by prompting an AI assistant / Lovable / Replit / Gemini
or ChatGPT APIs, with a polished-looking front end and shallow or fake data
underneath. The explicit "fun twist counts" line means a memorable angle can beat
a more serious but generic build.

## Most likely entry types, ranked by crowdedness

Rankings are inference from comparable hackathons, Devpost project patterns and
API path-of-least-resistance — no Winterfest submissions were publicly visible as
of 7 Dec 2026.

### 1. Weather-risk dashboard / severe-weather alert app — most crowded

Enter city/ZIP/postcode → conditions, 5–7 day forecast, warning banner,
red/amber/green risk score, generic safety tips. Open-Meteo (no key), OpenWeatherMap
or WeatherAPI, often Leaflet/Mapbox. It is the literal first idea from the theme,
the APIs are free, and an AI coding tool scaffolds it in an hour.
**Demo:** type a snowy city, show a red warning and tips.
**Weakness:** creativity near zero — judges will see several. Mild demo week =
"low risk, stay warm" = a weather app with a warning colour. Usually no real
official alerts, just temperature thresholds dressed as warnings.

### 2. AI chatbot "winter emergency assistant"

"Ask Frosty / WinterAid AI" — hypothermia, frostbite, driving on ice. A
Gemini/OpenAI wrapper with a system prompt and suggested-question chips. Easiest
impressive-looking beginner build; RescueHacks (comparable beginner emergency
hackathon) literally lists "AI emergency checklist generator", "weather warning
simplifier", "first aid question organizer" as example projects. Devpost is full
of near-identical first-aid chatbots (e.g. First AId, 8 Feb 2025).
**Demo:** ask "What do I do if my car skids on ice?", read the fluent answer.
**Weakness:** it is a wrapper. Answers unverifiable, potentially unsafe medical
advice, one edge-case probe from a hallucination. Hard to say what *they* built.

### 3. Map of shelters / warm spaces / hospitals / food banks

Leaflet/OpenStreetMap or Google Maps pins, filter chips, "near me". A disaster-
hackathon staple (Community Resource Finder, SafeHaven, Adapto on Devpost).
**Demo:** allow location, pins appear, click one.
**Weakness:** data scraped, stale, US-only, or hardcoded sample pins — a judge
clicking a "shelter" may find a closed library. Several teams, same map, different
colours.

### 4. SOS button / emergency contacts / family alert app

Big red SOS button, saved contacts, share-my-location, pre-written message, fake
"alert sent" confirmation. "Emergency services" in the theme pulls teams toward
911/999 thinking. Archetype: Storm Safety Assistant (post-Texas-winter-storms).
**Demo:** press SOS, countdown, sent-message screen — to nobody real.
**Weakness:** collapses under one question: who receives it? No real dispatch
integration is possible, so it is theatre. Safety/liability framing usually absent.

### 5. Preparedness checklist / emergency-kit / family-plan generator

Short quiz (household size, pets, medical needs, car?) → checklist, shopping list,
printable plan. No API needed, always "works" regardless of weather, feels
responsible and complete. The obvious "prepare" verb from the theme.
**Demo:** tick "elderly parent + dog", receive a tidy checklist.
**Weakness:** checklists are the default output of every AI assistant; content is
generic ("stock water, blankets, torch"). Unless personalisation visibly changes
decisions, judges skim it.

### 6. Community help board / volunteer matching / neighbour check-in

Post a request ("driveway shovelled", "need groceries"), volunteers claim it; or a
check-in dashboard for elderly neighbours. CRUD app with login and status tags.
**Demo:** two browser windows — post, claim, mark complete.
**Weakness:** empty-network problem; demos as seeded fake data. Safeguarding
(strangers visiting vulnerable people) almost never addressed. Overclaims
"community platform" for a to-do list.

### 7. First-aid / survival guide with quizzes or a game

Cards for hypothermia, frostbite, carbon monoxide, burst pipes; symptom-checker
decision tree; "survive the blizzard" mini-game; school-closure predictor.
Content-only, suits beginners/designers, no APIs to break.
**Weakness:** static content reads as a school project, not a tool. Creativity only
survives if the game/twist is genuinely fun — which, given the judging wording, is
also its upside.

### 8. Safe-route / winter travel planner

Route A→B avoiding icy roads, closures, shelter stops. Winter Way did
shelter-to-shelter bus routing for Canadian commuters.
**Weakness:** real ice/closure data isn't freely available at street level, so
"safe route" is usually a normal route with snow icons. Geocoding/routing APIs,
keys and quotas break live demos.

### 9. First-responder dashboard / dispatch & triage simulator — least crowded, most overclaimed

Dark-mode command centre: incident list, heatmap, unit status, AI triage scores.
All seeded/fake data. Ambitious teams hear "first responders" and build the
impressive-looking end.
**Weakness:** no real workflow knowledge — a dashboard skin over invented data.
Explanation can't answer "how would a real dispatcher use this?"

**Also expect a tail of:** winter mental-health / seasonal-affective companions,
"dress warmly" outfit recommenders, snow-day school-closure predictors, pet-safety
apps. Individually uncommon, collectively the "cute twist" lane.

## Where Cold Snap Helper sits

It is the intersection of **#1 (weather-risk by location)** and **#5 (personalised
checklist/plan)** — the two most crowded spots in the field. On a thumbnail and in
the first 20 seconds of video it will look like "another weather app that tells you
to buy blankets", and a judge who has seen three risk dashboards and two checklist
generators may categorise it before its differences register.

What genuinely separates it, and must be made visible fast:

- **UK postcode specificity.** Most of the field defaults to US ZIP codes, generic
  city search, or no location. UK-specific plain-English risk is a real
  differentiator — but non-UK judges may not feel the postcode moment, so the demo
  must explain *why* local matters (same day: Barnet low vs Scottish Highlands high).
- **Printable one-page plan.** Almost nobody else optimises for paper. A concrete
  artefact a judge can picture on a fridge beats an in-app checklist that dies with
  the phone battery. Show it printed/print-previewed in the demo, not buried as a button.
- **Personalisation that changes decisions**, not just list length. Visibly
  different plans for different households (medical equipment, baby, living alone,
  no car) beat generic generators; a few items added/removed reads as #5.
- **The mild-week demo problem** is the biggest "another one of those" risk: if
  every postcode tried during judging shows LOW, the product appears to do nothing.
  The labelled severe-weather sample mode is close to essential, and the video
  should lead with a high-risk example before a live low-risk one. (See DEMO.md for
  the live-first-then-sample sequencing that keeps this honest.)

**Net: crowded neighbourhood, defensible exact spot** — provided the pitch leads
with "UK postcode → plain-English risk → a printed plan for your fridge", not with
the forecast.

## Whitespace entrants are unlikely to cover

1. **Power-cut planning for electricity-dependent medical equipment** (oxygen
   concentrators, powered wheelchairs, refrigerated insulin, home dialysis).
   UK hooks: free Priority Services Register, call 105. Almost no teen team knows
   this world. High stakes, specific user, clear checklist logic.
2. **Rough sleepers and outreach workers.** Severe-weather night triage, shelter
   beds, when emergency provision triggers. Teams build shelter maps for the
   public, not the outreach workflow or the stale-bed-data problem.
3. **The unglamorous home failures:** burst pipes, boiler breakdown, stopcock
   location, frozen condensate pipes, carbon monoxide from candles/generators.
   Winter's real UK emergencies are mostly domestic. A calm decision-tree ("water
   coming through ceiling: do these 4 things in order") is buildable and rare.
4. **Offline-first / no-smartphone design.** Printable fridge cards, SMS flows,
   battery-budget calculators ("your phone has 18% and the power is out — here is
   your plan"), large-print/easy-read, dementia-friendly check-ins. Everyone else
   assumes a charged phone with signal — precisely what fails in the emergency.
5. **Specific workforces' winter mornings:** district nurses/care workers deciding
   visit order on icy roads; school caretakers deciding gritting/closure; gritting
   crews; delivery riders; crossing patrols. A prioritisation tool for one named
   job demos with a clear story.
6. **Escalation-based check-ins for people living alone** — not "message your
   neighbour" (crowded, #6) but a system that escalates to a named contact only
   when there is *no reply* by a set time, with false-alarm handling. The
   failure-mode design is the interesting part nobody will do.
7. **Non-obvious real data:** council gritting routes, flood warnings, river
   levels, pharmacy hours, warm-space directories, transport disruption,
   energy-cost/cold-home modelling. Teams use weather APIs; almost none join
   weather to a second, decision-changing dataset. (Cold Snap Helper can: see
   RESEARCH.md — Met Office RSS, UKHSA alerts, EA flood API, all free/no-key.)
8. **The 999-call handover:** what a call handler actually needs, offline
   medical-summary/ICE card, precise rural location description. Grounded in a
   real, narrow moment instead of a fake dispatch dashboard (#9).
9. **Recovery, not just response:** thaw-day flooding, checking pipes after a
   freeze, insurance documentation, replacing spoiled food/medicine after an
   outage. Nearly everyone builds prepare/respond and ignores the week after.
10. **Playable simulation / humour twist:** run a small town through a cold snap
    with limited gritters, ambulances and shelter beds; or a deadpan "is school
    closed tomorrow?" predictor. The criteria explicitly reward a fun twist, and a
    game explains trade-offs better than another dashboard.

## Sources (accessed 7 Dec 2026)

- Hackstead: Winterfest, Devpost — theme, rules, prizes, judging wording:
  https://hackstead.devpost.com/
- Participant-count trackers (80 on 6 Dec; 94–95 on 7 Dec 2026):
  https://hackathontracker.com/hackathons/hackstead-winterfest-1btkh/ and
  https://www.launchpanda.dev/vibe-jams/hackstead-winterfest
- RescueHacks (beginner student emergency hackathon; example-project list):
  https://rescue-hacks-30680.devpost.com/
- WeatherWise Hack 2026: https://weatherwise-hack.devpost.com/
- Storm Safety Assistant: https://devpost.com/software/storm-safe
- Winter Way: https://devpost.com/software/winter-way
- First AId (Gemini first-aid chatbot, 8 Feb 2025): https://devpost.com/software/first-aid-67rax3
- Resource-map archetypes: https://devpost.com/software/community-help-locator ,
  https://devpost.com/software/safehaven-xcnhyv , https://devpost.com/software/adapto-for-humanity
- Offline-first emergency PWA example (EcoPulse): https://devpost.com/software/ecopulse-y4ew2d
- Free weather API comparison: https://api-catalog-three.vercel.app/compare/weather-api
- UK winter-preparedness specifics (Priority Services Register, 105, burst pipes):
  https://www.dorsetcouncil.gov.uk/w/cold-weather-advice and
  https://sampfordpeverellparishcouncil.gov.uk/news/news-article-title-here-2/

**Caveat:** rankings 1–9 are inference from comparable hackathons, Devpost project
patterns and API path-of-least-resistance, not observed Winterfest entries — no
submissions were publicly visible as of 7 Dec 2026.
