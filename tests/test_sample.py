"""Sample cold-snap tests — the demo path must show the full risk range."""

import sys
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.risk import assess_day, build_checklist, overall_level, sample_forecast


def test_sample_runs_calm_to_severe():
    days = [assess_day(d) for d in sample_forecast(date(2026, 12, 7))]
    assert len(days) == 7
    assert days[0].level == "LOW"
    assert overall_level(days) == "SEVERE"
    assert {d.level for d in days} == {"LOW", "MODERATE", "HIGH", "SEVERE"}


def test_sample_checklist_covers_severe_prep():
    days = [assess_day(d) for d in sample_forecast(date(2026, 12, 7))]
    items = [i["item"] for i in build_checklist(days, {"vulnerable_neighbour": True})]
    assert any("power-cut kit" in i for i in items)
    assert any("neighbour" in i.lower() for i in items)
    assert any("de-icer" in i for i in items)
