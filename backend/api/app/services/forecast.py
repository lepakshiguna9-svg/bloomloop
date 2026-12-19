"""BloomForecast — floral waste estimate for an event.

Backend fallback: a transparent rule-based estimate so the API works end-to-end now.
If the Intelligence Engine ships a forecaster, swap the body of `estimate()`; the
response shape stays the same. Coefficients are placeholders for Member 4 to calibrate.
"""
from __future__ import annotations

from app.core.util import round_kg

METHOD = "rule_based_v1"
RANGE_PCT = 0.25
PER_GUEST_KG = {"light": 0.03, "medium": 0.06, "heavy": 0.10}
ITEM_KG = {
    "garlands": 0.5,
    "centerpieces": 0.8,
    "stage_backdrops": 15.0,
    "mandaps": 25.0,
    "car_decorations": 3.0,
    "bouquets": 0.4,
}


def estimate(guest_count: int, decor: dict) -> dict:
    level = decor.get("level", "medium")
    items = decor.get("items", {})
    breakdown = {"guests": round_kg(guest_count * PER_GUEST_KG[level])}
    for name, kg in ITEM_KG.items():
        count = int(items.get(name, 0))
        if count:
            breakdown[name] = round_kg(count * kg)
    total = round_kg(sum(breakdown.values()))
    return {
        "estimated_waste_kg": total,
        "range_kg": [round_kg(total * (1 - RANGE_PCT)), round_kg(total * (1 + RANGE_PCT))],
        "method": METHOD,
        "breakdown": breakdown,
    }
