#!/usr/bin/env python3
"""One-off Open-Meteo archive fetch for the bundled December 2022 replay.

Network is used only when this tool is run deliberately. The demo never fetches
archive weather live; it uses the generated static/js/data/dec2022-archive.js.
"""

import json
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

LATITUDE = 51.5072
LONGITUDE = -0.1276
PLACE = "London reference point, England"
START_DATE = "2022-12-05"
END_DATE = "2022-12-25"
SOURCE_URL = (
    "https://archive-api.open-meteo.com/v1/archive"
    f"?latitude={LATITUDE}&longitude={LONGITUDE}"
    f"&start_date={START_DATE}&end_date={END_DATE}"
    "&hourly=temperature_2m,apparent_temperature,precipitation,snowfall,wind_speed_10m"
    "&daily=temperature_2m_min,temperature_2m_max,precipitation_sum,snowfall_sum"
    "&timezone=Europe/London"
)
OUT = Path("static/js/data/dec2022-archive.js")


def main():
    with urllib.request.urlopen(SOURCE_URL, timeout=30) as response:
        body = json.loads(response.read().decode("utf-8"))

    hourly_times = body.get("hourly", {}).get("time", [])
    daily_times = body.get("daily", {}).get("time", [])
    if len(daily_times) != 21 or not hourly_times:
        raise RuntimeError(f"Unexpected archive shape: {len(daily_times)} days, {len(hourly_times)} hours")

    daily = []
    for index, date in enumerate(daily_times):
        gust_values = body["hourly"]["wind_speed_10m"][index * 24:(index + 1) * 24]
        daily.append({
            "date": date,
            "tempMinC": body["daily"]["temperature_2m_min"][index],
            "tempMaxC": body["daily"]["temperature_2m_max"][index],
            "precipMm": body["daily"].get("precipitation_sum", [0] * len(daily_times))[index] or 0,
            "snowCm": body["daily"].get("snowfall_sum", [0] * len(daily_times))[index] or 0,
            "gustKmh": max((value for value in gust_values if isinstance(value, (int, float))), default=0),
        })

    hourly = []
    for index, timestamp in enumerate(hourly_times):
        hourly.append({
            "t": timestamp,
            "tempC": body["hourly"]["temperature_2m"][index],
            "apparentTempC": body["hourly"].get("apparent_temperature", [None] * len(hourly_times))[index],
            "precipMm": body["hourly"].get("precipitation", [0] * len(hourly_times))[index] or 0,
            "snowCm": body["hourly"].get("snowfall", [0] * len(hourly_times))[index] or 0,
            "gustKmh": body["hourly"].get("wind_speed_10m", [0] * len(hourly_times))[index] or 0,
        })

    bundle = {
        "provenance": "OFFICIAL",
        "source": "Open-Meteo historical archive, ERA5 reanalysis — reconstructed weather, not the forecast available at the time",
        "sourceUrl": SOURCE_URL,
        "fetchedAt": datetime.now(timezone.utc).isoformat(),
        "place": PLACE,
        "coordinates": {"latitude": LATITUDE, "longitude": LONGITUDE},
        "window": {"startDate": START_DATE, "endDate": END_DATE},
        "documentedWindows": [
            {
                "label": "Level 3 cold weather action alert",
                "startDate": "2022-12-09",
                "endDate": "2022-12-16",
                "source": "NHS England, cold weather alert issued 9 December 2022",
                "sourceUrl": "https://www.england.nhs.uk/2022/12/cold-weather-alert-level-3-cold-weather-action-19/",
            },
            {
                "label": "Extended alert, ice impacts, and transition to milder weather",
                "startDate": "2022-12-18",
                "endDate": "2022-12-19",
                "source": "Met Office media centre, 18 December 2022",
                "sourceUrl": "https://www.metoffice.gov.uk/about-us/news-and-media/media-centre/weather-and-climate-news/2022/amber-warning-issued-amid-cold-weather",
            },
        ],
        "limitations": [
            "ERA5 reanalysis is reconstructed weather, not the forecast available at the time.",
            "A London reference point cannot represent every UK street or microclimate.",
            "Households, contact failures, escalation, and outcomes remain modelled scenarios; there is no household-level ground truth here.",
        ],
        "hourly": hourly,
        "daily": daily,
    }
    OUT.write_text("export const DEC2022_ARCHIVE = " + json.dumps(bundle, separators=(",", ":")) + ";\n", encoding="utf-8")
    print(f"Wrote {len(daily)} days / {len(hourly)} hours to {OUT} ({OUT.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
