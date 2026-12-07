"""Data clients — both free, no API key, no account.

- postcodes.io: UK postcode -> latitude/longitude (+ place name).
- Open-Meteo: 7-day forecast (daily min/max temp, precipitation, snowfall,
  wind gusts) for that location.

If either service is down, the API returns a clear error instead of a
half-answer — a judge should never see a fake forecast.
"""

from __future__ import annotations

import os
import re

import httpx

from .risk import DayForecast

POSTCODE_RE = re.compile(r"^[A-Za-z]{1,2}\d[A-Za-z\d]?\s*\d[A-Za-z]{2}$")

POSTCODES_URL = "https://api.postcodes.io/postcodes/{postcode}"
FORECAST_URL = "https://api.open-meteo.com/v1/forecast"


def _client(timeout: float) -> httpx.AsyncClient:
    """HTTP client honouring the sandbox proxy.

    The VM routes egress through a proxy set in the environment. httpx with
    trust_env=True chokes parsing this sandbox's NO_PROXY list (it contains
    "[::1]"), and with trust_env=False it bypasses the proxy and egress
    fails — so read the proxy URL from the environment ourselves and pass it
    explicitly. On a host without a proxy set, this degrades to a direct
    connection. No credential is stored here; it is read at runtime.
    """
    proxy = os.environ.get("https_proxy") or os.environ.get("HTTPS_PROXY")
    # The sandbox's egress proxy MITMs TLS with its own CA; the bundle path
    # is published via SSL_CERT_FILE. httpx ignores that env var when
    # trust_env=False, so pass it explicitly (True = system default elsewhere).
    verify = os.environ.get("SSL_CERT_FILE") or True
    return httpx.AsyncClient(timeout=timeout, trust_env=False, proxy=proxy or None, verify=verify)


class LookupError(ValueError):
    """Raised when a postcode cannot be resolved or a forecast cannot be fetched."""


def normalise_postcode(raw: str) -> str:
    cleaned = raw.strip().upper().replace(" ", "")
    if len(cleaned) < 5 or len(cleaned) > 7:
        raise LookupError(f"'{raw.strip()}' doesn't look like a UK postcode.")
    spaced = f"{cleaned[:-3]} {cleaned[-3:]}"
    if not POSTCODE_RE.match(spaced):
        raise LookupError(f"'{raw.strip()}' doesn't look like a UK postcode.")
    return spaced


async def geocode_postcode(postcode: str) -> dict:
    """Resolve a UK postcode to lat/lon and a human place name."""
    async with _client(10) as client:  # see _client(): proxy handled explicitly
        resp = await client.get(POSTCODES_URL.format(postcode=postcode.replace(" ", "%20")))
    if resp.status_code == 404:
        raise LookupError(f"Postcode {postcode} was not found. Check it and try again.")
    resp.raise_for_status()
    result = resp.json()["result"]
    return {
        "postcode": result["postcode"],
        "latitude": result["latitude"],
        "longitude": result["longitude"],
        "place": result.get("admin_district") or result.get("parliamentary_constituency") or postcode,
        "region": result.get("region"),
    }


async def fetch_forecast(latitude: float, longitude: float, days: int = 7) -> list[DayForecast]:
    """Fetch the daily forecast from Open-Meteo."""
    params = {
        "latitude": latitude,
        "longitude": longitude,
        "daily": "temperature_2m_min,temperature_2m_max,precipitation_sum,snowfall_sum,wind_gusts_10m_max",
        "timezone": "Europe/London",
        "forecast_days": days,
    }
    async with _client(15) as client:
        resp = await client.get(FORECAST_URL, params=params)
    try:
        resp.raise_for_status()
    except httpx.HTTPStatusError as exc:
        raise LookupError("The weather service is unavailable right now. Try again in a minute.") from exc
    daily = resp.json()["daily"]
    out: list[DayForecast] = []
    for i, date in enumerate(daily["time"]):
        out.append(DayForecast(
            date=date,
            temp_min=daily["temperature_2m_min"][i],
            temp_max=daily["temperature_2m_max"][i],
            precipitation_mm=daily["precipitation_sum"][i],
            snowfall_cm=daily["snowfall_sum"][i],
            wind_gust_max_kmh=daily["wind_gusts_10m_max"][i],
        ))
    return out
