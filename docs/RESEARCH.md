# Research — data sources and idea check

Checked 7 Dec 2026. Judging criteria (Devpost, no published weights): **Creativity**,
**Does it work?**, **How well you explain it**. Everything below is scored against those
three, for a solo builder working in evening-sized chunks alongside school.

## Verdict on the idea

Nothing clearly beats Cold Snap Helper. Its weakness is real — "postcode → weather
risk → checklist" is a crowded shape (National Grid already has a personalised
power-cut plan builder; snow-day calculators already turn forecasts into a
percentage). But the closest challenger (a route ice-risk planner) gains maybe one
point on Creativity and loses at least one on "Does it work?" — the OSRM demo routing
server has no uptime guarantee, and air temperature at forecast-grid resolution is
not road-surface temperature, so segment-level "ice risk" is partly false precision.
Cold Snap Helper already exists, is live-verified (Barnet LOW vs Inverness HIGH), and
runs on the cleanest data of any candidate. Switching would gamble a working entry
for a prettier map.

Evidence hook worth using in the pitch: UKHSA reported **2,544 cold-associated
deaths** across three cold episodes in winter 2024–25, with mortality peaking around
**five days after** the cold weather and staying elevated up to nine days.
"The danger isn't just the cold night, it's the days after" is a surprising,
evidence-based hook no generic weather app uses.
Source: https://www.thefreelibrary.com/UKHSA+alert+after+2%2c544+deaths+with+active+warnings+now+in+place%3b+The...-a0875428618

### Alternatives assessed

| Idea | Why not |
|---|---|
| Route ice-risk planner | Most creative data-backed alternative; OSRM demo server no uptime guarantee, false precision on road ice, 2–3 evenings with breakage risk on odd routes. Steal its wow in miniature later if time. |
| Warm-hub / warm-space finder | Real gap, real data (Open Innovations collates 8,925 warm spaces: https://warm.open-innovations.org/about; Warm Welcome lists 6,000+: https://www.warmwelcome.uk/find-a-space) — but directories are stale/duplicated, opening-hours formats messy. A judge finding a closed listing kills "Does it work?". Better as a signpost feature than a rebuild. |
| Flood-risk checker | EA flood API is excellent (below) but GOV.UK/EA already do this, and "no warnings" is a boring demo on a dry day. England only. |
| Power-cut prep planner | No unified outage API (powercut.io scrapes 7 operators: https://powercut.io/gb/); National Grid already offers a plan builder. Generic without live data, fragile with it. |
| Neighbour check-in / mutual-aid board | Most "community" of all, but cold-start kills the demo (empty board, seeded fake users) and publishing vulnerable people's needs raises safeguarding/privacy issues. |
| Community snow-clearing map | Same cold-start problem; no verification of cleared paths. |
| Gritter-route tracker | Fatal data gap: only ~14 official live trackers; ~240 councils publish static route maps only, no unified API (https://liveaccidenttracker.com/gritter-tracker). |
| "Is school open?" checker | No source of truth — each school decides; snow-day calculators already exist. Reads as a novelty next to emergency-services entries. |
| First-responder call triage helper | Safety/liability red flag: unvalidated emergency advice from a student tool; generic chatbot demo. |

### Steals for Cold Snap Helper (creativity without scope creep)

Ordered by value per evening-hour. The first three need no new APIs:

1. **Reframe around a person, not a postcode: "Make a plan for someone you worry
   about."** A "who is this for?" step (me / elderly relative / vulnerable
   neighbour) that changes checklist wording and generates **timed check-in
   prompts** — on the coldest day, again 2 days later, again 5 days later, citing
   the UKHSA finding above. Biggest creativity lift available; pure date
   arithmetic on the existing forecast.
2. **"Thaw day" burst-pipe warning.** Detect freeze-then-rapid-thaw in the 7-day
   data already fetched: "pipes are most likely to burst on Thursday's thaw — know
   where your stopcock is." Counterintuitive, specific, zero API cost.
3. **Signpost card on HIGH risk / vulnerable-person mode:** link out to Warm
   Welcome's postcode finder (don't ingest 8,925 messy records), the free
   **Priority Services Register** (extra help in power cuts, widely under-claimed),
   call **105** for power cuts, Cold Weather Payment eligibility. Static links,
   directly answers "what do I actually do?"
4. **Copy-as-text summary for WhatsApp/SMS** — plain-text plan to send to a
   neighbour or family group. Cheap, demos well, signals accessibility thinking.
5. **Stretch only:** one-line EA flood check for English postcodes (labelled
   England-only), or a miniature route strip ("the drive to them: coldest point
   −3°C near Carlisle"). Only after the demo video is safe.

## Data sources — what to add, apply for, or skip

Bottom line: **three real, free, no-key official sources can be added now** — Met
Office warnings RSS, UKHSA cold-health alerts API, Environment Agency flood
warnings. Together they turn the app from "forecast only" into "forecast + official
warnings + health alert + flood risk".

### 1. Met Office NSWWS warnings — ADD NOW via RSS; APPLY IN PARALLEL for API

Official severe-weather warnings (yellow/amber/red; snow, ice, wind, rain), up to
7 days ahead.

- **RSS — free, no key, live today.** UK feed plus 16 regional feeds. UK feed
  fetched successfully 7 Dec 2026 (currently empty = no warnings in force). Terms:
  attribute the Met Office and link through to the full warning; feeds may be
  discontinued at any time.
  - Feeds page: https://weather.metoffice.gov.uk/guides/rss
  - UK feed (verified live): https://weather.metoffice.gov.uk/public/data/PWSCache/WarningsRSS/Region/UK
  - Regional pattern (e.g. `.../Region/se` London & South East, `.../Region/nw`,
    `.../Region/wl`): https://feeder.co/knowledge-base/rss-feed-creation/weather-rss-feeds/
- **NSWWS API v1.1 via Weather DataHub — free tier, key required, self-serve.**
  Register → subscribe → API key (`apikey` header); Atom feed updated on
  issue/update/cancel/expire. Free quota quoted by a secondary catalogue as 20,000
  calls/24h — confirm at sign-up.
  - https://datahub.metoffice.gov.uk/
  - https://datahub.metoffice.gov.uk/docs/g/category/warnings/overview
  - https://datahub.metoffice.gov.uk/support/faqs
- **NSWWS API v1.0 (older route) — contact form**, no published turnaround. Prefer
  DataHub v1.1. https://metoffice.github.io/nswws-public-api/

Integration: map the postcode's region (postcodes.io) to the RSS region, parse
server-side, show an official-warning banner above the app's own risk score, linking
to the Met Office warning. Swap RSS for the API later for precise warning areas.
**Highest-value single addition.**

### 2. UKHSA Cold-Health Alerts — ADD NOW

Alert level (green/yellow/amber/red) for each of the 9 English regions, core season
1 Nov–31 Mar, issued jointly by UKHSA and the Met Office. **England only.**
First yellow alerts this winter: 12–14 Nov and 15–24 Nov 2026; all regions back to
no alert as of 24 Nov 2026.

- **Public API, no authentication required** (stated in the official developer
  guide). JSON; metric `cold-alert_headline_matrixNumber`. Beta; one geography per
  request; budget an hour or two to find the exact path via their Swagger docs.
  - https://ukhsa-dashboard.data.gov.uk/weather-health-alerts/cold
  - https://ukhsa-dashboard.data.gov.uk/access-our-data/getting-started
  - https://ukhsa-dashboard.data.gov.uk/access-our-data/data-structure
  - https://ukhsa-dashboard.data.gov.uk/metrics-documentation/cold-health-alert-risk-score
  - Season news: https://www.gov.uk/government/news/ukhsa-issues-first-cold-health-alert-of-winter-202627

Integration: postcode → English region → alert level as a "health risk for
vulnerable people" card; escalate checklist items (check on neighbours, heat one
room to 18°C) at yellow+. For non-England postcodes show "UKHSA alerts cover
England only" rather than a blank. A genuinely different signal from the forecast,
directly on-theme.

### 3. Environment Agency flood warnings API — ADD NOW

Live flood alerts/warnings for England with severity (1 = severe … 3 = flood alert),
affected area, river/county, plain-English message, raise/change times. Updated
every 15 minutes. Thaw + rain-on-snow flooding is a classic cold-snap follow-on.

- **Free, no key, no registration**, Open Government Licence v3, CORS enabled.
  Required attribution: "This uses Environment Agency flood and river level data
  from the real-time data API (Beta)". Beta, no SLA — fine for a hackathon with the
  caveat stated.
  - https://www.data.gov.uk/dataset/6729b3c0-e7a1-4122-aa41-8a8ab810d7c4/environment-agency-flood-monitoring
  - Docs: https://environment.data.gov.uk/flood-monitoring/doc/reference
  - Endpoint shape: `GET https://environment.data.gov.uk/flood-monitoring/id/floods`
    with `lat`/`long`/`dist` (km), `county`, `min-severity` filters.

Integration: reuse lat/long from postcodes.io, query floods within ~10 km, show any
alert/warning as its own card plus flood-prep checklist items. Label England-only.
Easiest of the three integrations.

### 4. Gritting / road surface temperatures — SKIP

No national live source. Fragmented council datasets on data.gov.uk are static
route maps, not "gritted tonight" status. National Highways' developer portal
(register + key) has closures/VMS/diversions for the strategic network — no
gritting or road-surface-temperature product. https://developer.data.nationalhighways.co.uk/

Instead: keep the app's own ice-risk logic, phrased as "assume untreated side
roads and pavements are icy". Name the gap in the submission — honest scoping.

### 5. Power-cut data — SKIP as data; ADD as signposting

No single UK-wide public outage API; each distribution network operator publishes
separately. UK Power Networks (London/SE/East only) has a near-real-time Live Faults
dataset (https://ukpowernetworks.opendatasoft.com/explore/assets/ukpn-live-faults/);
other operators have their own maps. Integrating six+ feeds is out of scope, and
UKPN-only data would silently fail for most postcodes — worse than none.

Do add to the printable plan: **"Power cut? Call 105 free"** (England, Scotland,
Wales; NI 03457 643 643) plus a link to powercut105.com. Zero integration cost.

### 6. Other candidates

- **Met Office DataPoint — dead.** Retired 1 Dec 2025; Weather DataHub is the
  successor. Do not build on it. https://www.metoffice.gov.uk/services/data/datapoint/datapoint-retirement-faqs
- **Sunrise/sunset — add now, trivial.** Already in the existing Open-Meteo call as
  daily variables. "Dark by 16:12 — do outdoor prep before then."
- **NHS/UKHSA winter advice — link, don't ingest.** No simple public content API.
  Summarise in own words (heat rooms you use to at least 18°C, layers, hot
  meals/drinks, check medicines) and link to NHS/UKHSA guidance.
- **School closures — skip.** No national API; per-school/council decisions. A
  "check your school/council site" checklist line is the right level.
- **Train disruption (National Rail Darwin) — skip.** Now via Rail Data
  Marketplace, free account + consumer key; station-based, pulls the app toward
  travel planning. https://opendata.nationalrail.co.uk/

## Recommended order of work

1. Met Office RSS warnings banner (keyless, official, highest credibility);
   register for Weather DataHub NSWWS in parallel.
2. UKHSA cold-health alert by region (keyless, distinct health signal).
3. EA flood warnings within 10 km (keyless, lat/long already in hand).
4. Free wins: sunrise/sunset in the plan; "call 105" line; NHS-aligned checklist
   wording with links.
5. Explicitly skip gritting, outage ingestion, school closures, Darwin, DataPoint —
   and say so in the submission with the reasons above.

*Caveats: DataHub free-tier quota/sign-up speed, UKHSA exact API path, and Rail
Data Marketplace approval are from documentation/secondary sources, not tested with
an account. RSS, UKHSA no-auth, and EA no-registration claims are from the
providers' own pages fetched 7 Dec 2026.*
