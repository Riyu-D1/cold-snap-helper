"""Cold Snap Helper — FastAPI backend.

One endpoint does the whole job:

    GET /api/risk?postcode=EN4+8TN&car=1&vulnerable=1&outdoor_pipes=1

    postcode -> postcodes.io (lat/lon) -> Open-Meteo (7-day forecast)
    -> risk engine (plain-English levels + reasons) -> personalised checklist

The frontend is a static single page served from /static, so the whole app
is one process: `uvicorn app.main:app --reload`.
"""

from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from .risk import assess_day, build_checklist, overall_level, plain_summary, sample_forecast
from .weather import LookupError, fetch_forecast, geocode_postcode, normalise_postcode

app = FastAPI(
    title="Cold Snap Helper",
    description="UK postcode winter-risk checker — Hackstead: Winterfest 2026.",
)

STATIC_DIR = Path(__file__).resolve().parent.parent / "static"


@app.get("/api/health")
async def health() -> dict:
    return {"status": "ok"}


def _build_response(*, postcode, place, region, latitude, longitude,
                    forecast, profile, sources, is_sample=False, summary_place=None) -> dict:
    day_risks = [assess_day(day) for day in forecast]
    level = overall_level(day_risks)
    summary = plain_summary(level, day_risks, summary_place or place)
    if is_sample:
        summary = "Sample cold snap (not a forecast): " + summary
    return {
        "postcode": postcode,
        "place": place,
        "region": region,
        "latitude": latitude,
        "longitude": longitude,
        "level": level,
        "summary": summary,
        "is_sample": is_sample,
        "days": [
            {"date": d.date, "level": d.level, "factors": d.factors, "advice": d.advice}
            for d in day_risks
        ],
        "checklist": build_checklist(day_risks, profile),
        "sources": sources,
    }


def _profile(car: bool, vulnerable: bool, outdoor_pipes: bool) -> dict:
    return {"has_car": car, "vulnerable_neighbour": vulnerable,
            "outdoor_pipes": outdoor_pipes}


@app.get("/api/risk")
async def risk(
    postcode: str = Query(..., description="UK postcode, e.g. EN4 8TN"),
    car: bool = False,
    vulnerable: bool = False,
    outdoor_pipes: bool = False,
) -> dict:
    try:
        clean = normalise_postcode(postcode)
        place = await geocode_postcode(clean)
        forecast = await fetch_forecast(place["latitude"], place["longitude"])
    except LookupError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:  # upstream service failure, not a bad postcode
        raise HTTPException(
            status_code=502,
            detail="A data service is unavailable right now. Try again in a minute.",
        ) from exc

    return _build_response(
        postcode=place["postcode"], place=place["place"], region=place["region"],
        latitude=place["latitude"], longitude=place["longitude"],
        forecast=forecast, profile=_profile(car, vulnerable, outdoor_pipes),
        sources=["Forecast: Open-Meteo (free, no key)",
                 "Postcode lookup: postcodes.io (free, no key)"],
    )


@app.get("/api/sample")
async def sample(car: bool = False, vulnerable: bool = False,
                 outdoor_pipes: bool = False) -> dict:
    """Demo cold snap through the same risk engine — labelled, never a forecast."""
    return _build_response(
        postcode="SAMPLE", place="Sample cold snap", region=None,
        latitude=None, longitude=None,
        forecast=sample_forecast(),
        profile=_profile(car, vulnerable, outdoor_pipes),
        sources=["Sample data for demonstration — not a forecast. "
                 "Live checks use Open-Meteo + postcodes.io."],
        is_sample=True, summary_place="your area",
    )


if STATIC_DIR.exists():
    app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


@app.get("/")
async def index() -> FileResponse:
    return FileResponse(STATIC_DIR / "index.html")
