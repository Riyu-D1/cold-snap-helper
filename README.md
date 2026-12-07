# Cold Snap Helper

**Type in a UK postcode. Find out if a freeze, ice or snow is coming this week — in plain English — and get a personal plan for it.**

Built solo for [Hackstead: Winterfest 2026](https://hackstead.devpost.com/) — theme: **Winter Emergency Services**.

## The idea in 30 seconds

Weather apps tell you it will be −2°C on Thursday. They don't tell you what that *means*: your pipes could burst, the pavement outside your door will be ice by morning, and your elderly neighbour hasn't been checked on. Cold Snap Helper closes that gap. One postcode in, and you get:

1. **A plain-English risk level** — Low / Moderate / High / Severe — for the next 7 days, with the exact reasons behind it ("Ice risk — rain falling as temperatures drop below freezing").
2. **A day-by-day breakdown**, so you can see which day is the dangerous one.
3. **A labelled sample cold snap** — one click previews a severe week through the same risk engine, so the checklist and plan still demonstrate themselves in a mild week. It is never presented as a forecast.
4. **A personalised prep checklist** — pipes, car, vulnerable neighbour, power-cut kit — tailored to the forecast and your household, tickable and saved on your device.
5. **A printable one-page emergency plan** with key numbers to fill in — the thing you stick on the fridge before the cold arrives.

## Why this wins

- **It works, end to end, on real live data** — a judge can type any UK postcode and see a real answer in seconds. No seeded demo data, no dead buttons.
- **The twist is the plan, not the forecast.** Forecasts are everywhere; a forecast translated into "do these three things before Thursday" is not.
- **It is built for the people winter actually hurts** — older people living alone, households with outdoor pipes, drivers — not for weather enthusiasts.
- **Small and finished beats big and broken.** One input, one answer, one plan.

## How to run it

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Then open http://127.0.0.1:8000 — try `EN4 8TN` (Barnet) and `IV2 3BW` (Inverness) to see the contrast.

Tests (no network needed):

```bash
pytest -q
```

## How it works

```
postcode ──▶ postcodes.io ──▶ lat/lon ──▶ Open-Meteo (7-day forecast)
                                              │
                                              ▼
                                    risk engine (app/risk.py)
                                    plain-English levels + reasons
                                              │
                                              ▼
                              personalised checklist + printable plan
```

- **Backend:** FastAPI (`app/main.py`) — one endpoint, `GET /api/risk?postcode=…`, plus static hosting for the frontend.
- **Risk engine:** `app/risk.py` — hand-written, explainable rules. No ML, no black box: every risk level traces back to the forecast numbers that produced it, and the UI shows those reasons.
- **Data:** Open-Meteo forecast API and postcodes.io — both free for non-commercial use, no API key, no account.
- **Frontend:** plain HTML/CSS/JS in `static/`, no build step, no framework.

## Hackstead rules note

Everything in this repo was built during the hackathon period (6–20 Dec 2026).

- **What I wrote myself:** the risk engine rules and plain-English summaries, the checklist logic, the FastAPI backend, the frontend, the tests.
- **What I used:** FastAPI + Uvicorn + httpx (libraries), Open-Meteo and postcodes.io (free public APIs), and Muse (AI assistant) for scaffolding help and code review — the idea, the risk rules and the final decisions are mine.

## What is next

- Met Office National Severe Weather Warnings as a second, authoritative UK data source (needs an API key — applying in parallel, not blocking).
- More household profiles (baby in the house, medical devices that need power, flat vs house).
- Deploy the live demo (Vercel frontend + hosted backend) and record the 3–5 minute demo video.

## Licence

MIT — free to use and adapt.
