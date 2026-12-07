"""Unit tests for the risk engine — pure functions, no network needed.

Run:  pytest -q
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.risk import BASE_CHECKLIST, DayForecast, assess_day, build_checklist, overall_level


def day(**overrides):
    base = dict(date="2026-12-07", temp_min=2.0, temp_max=6.0,
                precipitation_mm=0.0, snowfall_cm=0.0, wind_gust_max_kmh=30.0)
    base.update(overrides)
    return DayForecast(**base)


def test_mild_day_is_low():
    r = assess_day(day())
    assert r.level == "LOW"
    assert r.factors == ["No freeze, ice, snow or severe wind expected"]


def test_hard_freeze_is_high():
    r = assess_day(day(temp_min=-6.0, temp_max=-1.0))
    assert r.level == "HIGH"
    assert any("Hard freeze" in f for f in r.factors)


def test_freeze_thaw_with_rain_is_ice_high():
    r = assess_day(day(temp_min=-1.0, temp_max=3.0, precipitation_mm=2.0))
    assert r.level == "HIGH"
    assert any("Ice risk" in f for f in r.factors)


def test_heavy_snow_is_severe():
    r = assess_day(day(temp_min=-2.0, temp_max=0.0, snowfall_cm=6.0))
    assert r.level == "SEVERE"
    assert any("Heavy snow" in f for f in r.factors)


def test_light_snow_is_moderate():
    r = assess_day(day(temp_min=-1.0, temp_max=1.0, snowfall_cm=0.5))
    assert r.level == "MODERATE"


def test_strong_gusts_raise_level():
    r = assess_day(day(wind_gust_max_kmh=85.0))
    assert r.level == "HIGH"
    assert any("gusts" in f for f in r.factors)


def test_overall_level_is_worst_day():
    days = [assess_day(day()), assess_day(day(temp_min=-6.0)), assess_day(day(snowfall_cm=1.0))]
    assert overall_level(days) == "HIGH"


def test_checklist_stays_minimal_on_mild_week():
    days = [assess_day(day())]
    items = build_checklist(days, {})
    assert len(items) == len(BASE_CHECKLIST)
    assert not any("de-icer" in item["item"] for item in items)


def test_checklist_grows_with_risk():
    mild = [assess_day(day())]
    severe = [assess_day(day(temp_min=-6.0, temp_max=-1.0, snowfall_cm=6.0))]
    assert len(build_checklist(severe, {})) > len(build_checklist(mild, {}))


def test_checklist_profile_adds_items():
    days = [assess_day(day())]
    base = build_checklist(days, {})
    with_car = build_checklist(days, {"has_car": True})
    with_neighbour = build_checklist(days, {"vulnerable_neighbour": True})
    assert len(with_car) == len(base) + 1
    assert len(with_neighbour) == len(base) + 1
    assert any("neighbour" in item["item"].lower() for item in with_neighbour)
