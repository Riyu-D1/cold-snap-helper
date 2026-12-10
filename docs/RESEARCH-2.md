# Research round 2 — judges, field, winners, data (10 Dec 2026)

Commissioned after Riyansh's call that Cold Snap Helper is too basic and that
unlimited Devin SWE max makes a much more complex build possible. This round
answers: what will participants actually build now that AI coding tools are
allowed for everyone, what separates winners in that world, and what real UK
data can carry a complex build. Builds on JUDGES.md / LANDSCAPE.md / IDEAS.md /
RESEARCH.md (7 Dec) — corrections to those docs are flagged explicitly.

## Corrections to round 1

1. **The 29 Mar 2026 "win" did not happen.** For Shreyas Gandhe and Krishna
   Saketh Adimatyam, the 29 Mar 2026 Devpost badges are "Generalist" and
   "First in-person hackathon" — submission badges, not wins
   (https://devpost.com/shreyasgandhe1/achievements ;
   https://devpost.com/krishnaadimatyam/achievements). Atharv Ranjan's
   equivalents are 1 Mar 2026 (https://devpost.com/atharvranjan8/achievements).
   All three earned "Hackathon Winner Level 2" / "Dual Boot Winner" on
   **20 Sep 2026** — they have won, event/project unverified publicly. Do not
   build strategy on a March win.
2. **Cold-mortality figure corrected: 2,788, not 2,544.** UKHSA Cold Mortality
   Monitoring Report, winter 2024–25, published 18 Feb 2026, **corrected
   22 Oct 2026: 2,788 cold-associated deaths (95% CI 2,149–3,438)** across 3
   episodes (https://www.gov.uk/government/statistics/cold-mortality-monitoring-report-england-winter-2024-to-2025/cold-mortality-monitoring-report-winter-2024-to-2025).
   Lag structure: circulatory risk **peaks 4–6 days after exposure**, baseline
   ~10 days; respiratory rises ~3 days and is prolonged; flu/pneumonia ≥9 days.
   "Peak ~5 days" is fair for circulatory risk, not all-cause. Dose-response:
   risk rises steeply below 5°C (UKHSA curve vs 14.4°C reference); peer-reviewed
   England estimate +3.8% deaths per 1°C below regional thresholds of 4–8°C.
   Winter 2025–26 report: ~2,200 deaths, 5 episodes. **Use 2,788 with CI, label
   population-level, never predict deaths for a postcode.** Catching this
   correction is itself the honesty signal judge Sachin Gurjar rewards.
3. **Field is bigger than ~95.** Trackers on 10 Dec: 132 signed up
   (https://hackathontracker.com/hackathons/hackstead-winterfest-1btkh/),
   139 registered (https://www.launchpanda.dev/vibe-jams/hackstead-winterfest).
   No submissions publicly visible (gallery unpublished:
   https://hackstead.devpost.com/project-gallery ; participants login-walled).
   Organiser update ~4 Dec: "not many people have joined our discord" — many
   passive sign-ups (https://hackstead.devpost.com/updates).

## How many will actually submit (estimate)

Devpost benchmark: 5–33% of registrants submit
(https://info.devpost.com/explore/devpost-vs-hackathon-com); independent
calibration across 150 finished Devpost hackathons: median 28%
(https://devpost.com/software/winnable). Teen/beginner/school-term friction and
low Discord engagement pull down; free .xyz domain per submitting team pulls
up. **Working estimate: 25–40 submitted projects.** Winning = top ~3 of ~30,
not top 3 of 139. The panel will judge each in minutes.

## What participants will build in the AI-tools era

**The binding constraint is credits, not talent.** Lovable free plan: 5 build
credits/day, 30/month cap; Pro $25/month — most teenagers won't pay
(https://appinstitute.com/lovable-pricing/). Median entrant: ~30–50 AI prompts
total. Replit/v0 free tiers similarly metered.

**Median entry (inference from tool defaults):** one prompt → React + Tailwind
+ shadcn/ui + Lucide, Inter, indigo/purple gradient hero, three feature cards —
documented "distributional convergence" (shadcn/ui on 123,921 sites, HTTP
Archive Oct 2026, +192% YoY; https://www.dixi.agency/blog/why-ai-websites-look-the-same ;
https://troiana.net/insights/why-vibe-coded-apps-look-the-same/). Content:
"Stay Safe This Winter" hero, weather widget, generic checklist, first-aid
tips, chatbot bubble. Data hardcoded/mocked: invented shelters, static alerts,
risk score = random or `if temp < 0` dressed as AI. No tests. Demo video =
screen recording narrating buttons.

**Top 3–5 entries (inference):** paid tools or a strong team of 3–4 →
multi-tab dashboards: Leaflet shelter map, real Open-Meteo/OpenWeather call,
Gemini/OpenAI chatbot, Supabase auth + community board, SOS button, dark mode.
First screenshot genuinely impressive, 6–10 features. That is a
*polish/feature-count* ceiling, not a *correctness* ceiling: AI builders reach
"60–80% of a real product" then stall on permissions, data correctness, failure
handling (https://www.timtis.com/blog/ai-app-builders-that-ship-and-where-they-stall/).

**Failure modes judges will see ~10 times:** identical purple-gradient look;
fake data presented as live; login wall before value (Supabase template);
empty community board / SOS theatre; chatbot-as-product with hallucinated
emergency advice; broken live link at judging (expired key, cold start);
fake precision ("Risk: 73.4%"); no specific user; US-default content (ZIP,
Fahrenheit, 911, warming centers); vague/undisclosed AI use despite the
explicit disclosure rule.

## What wins when everyone has AI tools (verified winners)

Method note: Devpost galleries list winners first (verified where
cross-checkable: CSC Back-to-School gallery order matches organiser
announcement; LexHack first entry Overturn independently confirmed Grand
Prize). Ranks below are gallery-order inference unless confirmed.

- **LexHack 2026** (Sachin judged, 912 participants). Grand Prize **Overturn**:
  insurance denial letter → plain English, sourced rights, sendable appeal
  letter, "information, not advice" (https://devpost.com/software/overturn-h9ecsj).
  Underneath: verbatim quote + page for every extracted fact, deterministic
  rules engine (33 rules, each cited + dated; build fails if a rule is
  unsourced/stale), readability gate, WCAG verified in CI, "honest stop"
  instead of guessing, full AI disclosure. Its line: **"The model reads, the
  code decides, the human sends."** Rubric explicitly rewarded transparent
  AI-tool declaration (https://lexhack-2026.devpost.com/).
- **CSC Winter Sparkathon** (Sachin judged, beginner high-school, AI encouraged
  + disclosure required). Top entries: **Say It Back** (grandchild↔grandparent
  translator that fades; printable storybook; 47 unit + 53 e2e tests; honesty
  about Google speech servers — https://devpost.com/software/say-it-back);
  **SMS** (sign-language→sentence, refuses to guess at low confidence, F1/WER
  across seeds, scoped limitations — https://devpost.com/software/sms-3o8ejx);
  **HOUND** (Wi-Fi neural net from scratch to find people behind rubble;
  "Results are measured in simulation… The drone is a design, flown in the
  simulator"; failure-mode table; "Claude Code wrote most of the code… a script
  refuses to publish numbers that do not match the test results" —
  https://devpost.com/software/hound-hbuxap). CSC rubric: Learning incl.
  "accuracy of claims, and awareness of limitations"; Functionality: "A link
  alone is insufficient unless independently verifiable"
  (https://csc-winter-sparkathon.devpost.com/).
- **CSC Back-to-School** (Sachin judged). Gold **Second Opinion**: homework
  checking that never reveals answers; 78 tests; honest limitation stated
  plainly; explicit AI disclosure (https://devpost.com/software/second-opinion-d1rtel).
  Silver/Bronze: hyper-specific lived problems (school-email chaos; own
  school's laundry machines).
- **RescueHacks** (student emergency/AI). Organisers upfront: "The winning
  projects won't necessarily be the most technically complex… not the amount of
  code you write" (https://rescue-hacks-30680.devpost.com/). Top entries:
  **ApexShield** (offline wearable vision for blind users, personal story) and
  **MediAudit AI** (medical bill photo → plain-English dossier, every flagged
  charge citing the exact line, phone script, printable copy, named user
  "Rosa… $7,811 statement", every number labelled an AI estimate —
  https://devpost.com/software/mediaudit-ai-qb0eg3).
- Organiser-side analysis of ~90 AI-era projects (Oct–Nov 2026): judges weigh
  idea, wow moment, completeness, feasibility — "Notice what's missing: how
  impressive the code is. Nobody is reading it" — pitch multiplies all four;
  26/30 teams shipped working products in 3 hours, so shipping alone no longer
  differentiates (https://socia.ae/blog/how-to-win-your-first-hackathon).
- Devpost demo-video guide (from judging experience): app on screen within
  **10 seconds** (the "scrub test"), problem + who it's for within 30 seconds,
  ~15s problem / ~2min app / ~30s how-built for a 3-min video, prove it works
  on screen with realistic data, script in your own words (AI scripts "start to
  sound the same"), cover every criterion explicitly
  (https://info.devpost.com/blog/6-tips-for-making-a-hackathon-demo-video).

**Recurring winner pattern:** one named/stressed user + one-sentence promise;
plain-English output + take-away artefact (letter, printable, script);
receipts (every claim sourced/dated/measured, scope labelled); honest stops
(refuse/escalate instead of guessing, as a feature); tests/validation numbers
including failures; full specific AI disclosure; captioned screenshots that
each make one argument.

**Verdict — complexity vs story:** *Breadth* (more features/screens) is
worthless-to-negative in the AI era: everyone can generate it, it dilutes the
demo, and Hackstead's own rubric penalises "big but broken". *Depth behind one
journey* (real data, validation, guardrails, tests, honest limits) is the
remaining differentiator — but only if surfaced in plain English in the video
and first screen. Nobody scores your architecture; they score the evidence
your architecture produces. **Story + one perfect journey wins the first
impression; verified depth wins the tie-break. Raw complexity alone wins
nothing.**

## Panel taste, extended

- **Student organisers' own building style is ambitious and AI-forward.**
  **Quanta AI** (28 Mar 2026; team = Siddharth, Krishna, Atharv, Shreyas — the
  Hackstead leadership): "quantitative trading terminal", real-time yfinance
  data, Gemini, Sharpe ratios, **historical backtesting**, paper trading,
  personal/family-loss framing (https://devpost.com/software/quanta-vgit8l;
  v2 5 Sep 2026 https://devpost.com/software/quanta-n5gh1p). **Sayso**
  (Jul 2026): multi-agent workflow platform sold on plain-English input
  (https://devpost.com/software/sayso-haeb4w). Inference: this panel will not
  be hostile to scope, simulation, backtesting or AI use — Krishna's title is
  literally "AI Prompt Engineer". But the criteria *they wrote* reward
  originality/fun twist, working-ness, clear explanation incl. tool
  disclosure. Ambition must arrive pre-explained and demonstrably working.
  Note Quanta's backtesting: a validation/replay story speaks their language.
- **Sachin Gurjar:** no public judging-criteria statement found; judging record
  verified (LexHack, CSC ×2, United Hackathons V1, TechX Rwanda, Lake Oswego
  Hacks, Teens in AI). Winners of events he judged consistently show sourced
  claims, measured accuracy, limitation labelling, refusal-to-guess. His own
  product ethos: "Mapping India's quick commerce, honestly", methodology pages
  with "Honest limitations", refuses to publish plausible-but-wrong data
  (https://quickcommercemap.com/about ; https://quickcommercemap.com/faq).
- **Subash Rajaseelan:** Chief of Staff & Builder, SigIQ.ai (EverTutor);
  ex-founding PM Thinkverse; judged a Nov 2026 agent hackathon with ≤2-min
  demos (https://luma.com/bc8etq9q). No public criteria statement; inference
  stands: named user, plain-English value, crisp pitch.

## Data sources round 2 — verified live 10 Dec 2026

Fetched directly unless labelled docs-only. Headlines: **UKPN live faults is
the big new win** (keyless power-cut data); **UKHSA documented alert metric is
a trap** (returns empty — use page JSON); **postcodes.io already returns IMD
rank**; **Overpass failed live today** (timeout/502 — cache, never block demo).

| Source | Endpoint / status | Auth/CORS | Coverage | Demo enabler |
|---|---|---|---|---|
| UKHSA cold-health alerts (page JSON) ✓ | `GET https://ukhsa-dashboard.data.gov.uk/weather-health-alerts/cold`, parse embedded `{status,geography_name,refresh_date}`; take max refresh_date | None / `*` | England 9 regions; **today: Yellow NE, NW, Yorks & Humber; Green elsewhere** (refreshed 9 Dec) | Official alert banner, genuinely live state |
| UKHSA dashboard API ✓ | `api.ukhsa-dashboard.data.gov.uk/themes/…/topics/impact-of-cold/…/metrics/impact-of-cold_syndromic_emergencyDepartment_countsByDay` | None / `*` | England, weekly in season | Cold ED attendances vs baseline chart |
| UKHSA `cold-alert_headline_matrixNumber` ✗ | Documented, API returns `{"count":0}` — **trap, do not build on it** | — | — | Use page JSON instead |
| Met Office warnings RSS ✓ | `https://www.metoffice.gov.uk/public/data/PWSCache/WarningsRSS/Region/UK` (+ regional e.g. `/SE`) | None / **no CORS → server proxy** | UK; **no warnings in force 10 Dec** (feeds empty, pubDate 4 Dec) | Official warning cards; design the empty state |
| EA flood warnings ✓ | `environment.data.gov.uk/flood-monitoring/id/floods?lat=&long=&dist=` | None / `*`, OGL v3 | England, ~15-min; today 4 Flood Alerts England-wide, 0 near London | Live flood alert near postcode |
| EA river levels ✓ | `…/id/stations?lat=&long=&dist=` → `…/id/stations/{id}/readings?today` + `stageScale` | None / `*` | England, 15-min readings | "River rising" sparkline vs typical range |
| Open-Meteo archive ✓ | `archive-api.open-meteo.com/v1/archive?…&daily=temperature_2m_min,…` | None / `*`, CC BY 4.0, free tier non-commercial | ERA5 from 1940; verified Dec 2022 (London mins −3.0 to −5.6°C, 8–18 Dec) + Beast from the East (Barnet mean −3.8°C 28 Feb 2018) | Backtest/replay through same engine |
| Open-Meteo ensemble ✓ | `ensemble-api.open-meteo.com/v1/ensemble?…&models=icon_seamless` (39 members) | None; cost-weighted, cache hard | Global | Freeze probability: "31/39 members below 0°C" — honest uncertainty |
| UK Power Networks live faults ✓ | `ukpowernetworks.opendatasoft.com/api/explore/v2.1/catalog/datasets/ukpn-live-faults/records` | **None / `*`** | **London/SE/East only**, near-real-time; today 97 incidents, 24 unplanned; fields incl. postcodes affected, geopoint, restoration estimate (faults ≤5 customers omitted; customer counts sometimes 0 — don't over-claim) | **"Power cut on your street + ETA" — strongest live hook** |
| Warm spaces ✓ | `warm.open-innovations.org/data/places.geojson` (5.3 MB, bundle it) | None / `*`; **no licence in file** — attribute Open Innovations/Warm Welcome + "check before travelling" | UK-wide, 9,039 spaces, last checked 8 Dec 2026; hours text messy, parse defensively | Nearest warm space + hours = the action layer |
| postcodes.io ✓ | Already in scaffold; also returns **IMD rank + LSOA/MSOA codes** (EN4 8TN IMD 24872) | None / `*` | UK | Vulnerability score without another API |
| Census age by LSOA (docs) | No clean keyless API; bundle Census 2021 TS007/TS001 CSV (Nomis/ONS bulk) keyed by LSOA | Bundle | England & Wales | % 65+/85+ per neighbourhood |
| Carbon Intensity (NESO) ✓ | `api.carbonintensity.org.uk/intensity`, `/regional/postcode/{outcode}` | None / `*`, CC BY 4.0 | GB half-hourly; today 112 gCO₂/kWh, wind 50.6% | Grid-stress panel (cheap 6th source) |
| TfL Unified ✓ | `api.tfl.gov.uk/Line/Mode/tube/Status` worked anonymously | None anon (50/min) / `*` | London real-time | Travel disruption layer |
| OSM Overpass ✗ live | `overpass-api.de/api/interpreter` — **timeout then 502 today** | None / `*` | Global | Pharmacies/defibs/hospitals — **pre-bundle/cache only** |
| SEPA floods (Scotland) | Floodline HTML fetched; warnings RSS permission-based; not keyless-verified | Unclear | Scotland | Skip or scrape with risk |
| NRW floods (Wales) | Azure APIM portal, key via signup | **Key** | Wales | Skip unless Riyansh registers |
| EPC register | Bearer token via GOV.UK One Login | **Key/login** | England & Wales | Cold-home risk — gated, skip/bundle sample |
| National Highways | Developer portal account + key | **Key** | England strategic roads | Skip |
| police.uk ✓ | `data.police.uk/api/crimes-street/all-crime` | None / `*` | Monthly, ~2-month lag | Irrelevant — skip |

**Strongest fusion stack:** postcodes.io (glue + IMD) → Open-Meteo forecast +
ensemble + archive (probability + backtest) → UKHSA alert page-JSON + ED metric
→ UKPN faults + EA floods/river (live incident layer) → warm spaces + bundled
census age (vulnerability → action). Carbon/TfL optional; Met Office RSS via
proxy. Every number labelled **LIVE / OFFICIAL / MODELLED / SAMPLE** with
source + timestamp; graceful empty states ("No flood warnings in force —
checked 14:02" is a feature). A credit-constrained Lovable entrant cannot
wire, test and maintain 4–5 real feeds; that asymmetry is the margin.

## Implications for this entry

1. **Complex underneath, simple on the surface.** One journey, three deep
   systems, everything else cut. Complexity judges must be *told about* scores
   zero; complexity they can *see working in 30 seconds* scores on all three
   criteria.
2. **Spend Devin on evidence, not features:** multi-source fusion with
   provenance, deterministic engine ("the model reads, the code decides"),
   backtest/replay validation, tests, honest stops. Surface 2–3 numbers.
3. **Verifiability is the moat.** Feature count is copyable in one prompt;
   a leak-free backtest, live official alerts with timestamps, and published
   failure cases are not — especially not in 30 Lovable credits.
4. **Design against the template.** No purple gradient, no emoji headings, no
   generic cards, no US defaults. UK-specific, real place names, captioned
   screenshots, copy written by Riyansh (AI to tighten only).
5. **Cut list (copyable/empty/breakable):** auth/accounts, community board,
   SOS button, fake dispatch dashboard, chatbot-as-headline, safe-route on
   invented ice data. Each loses to this panel.
6. **Demo insurance is non-negotiable:** bundled demo data + deterministic
   seed + client-side core; live APIs as enhancement, badged with fetch time.
   The video must succeed even if every external API is down on 20 Dec.
