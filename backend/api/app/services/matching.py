"""CapacityMatch — compatibility, distance and transport cost between batches and partners.

The optimizer never invents transport costs (see optimization/NOTES.md), so the
backend computes them here. The compatibility rule mirrors the engine's
`_is_compatible` so the match list and the optimizer agree.
"""
from __future__ import annotations

from app.config import get_settings
from app.core.util import EPS_KG, haversine_km


def road_km(a: dict, b: dict) -> float:
    """Approximate road distance between {lat, lon} points."""
    return round(haversine_km(a["lat"], a["lon"], b["lat"], b["lon"]) * get_settings().road_factor, 2)


def compatibility_issues(batch: dict, partner: dict) -> list[str]:
    issues = []
    if not partner.get("is_verified"):
        issues.append("partner_not_verified")
    if not partner.get("is_available", True):
        issues.append("partner_unavailable")
    if batch["condition"] not in partner["accepted_conditions"]:
        issues.append("condition_not_accepted")
    accepted = partner.get("accepted_flowers") or []
    if accepted and not any(ft in accepted for ft in batch["flower_types"]):
        issues.append("flower_type_not_accepted")
    return issues


def within_service_area(partner: dict, distance_km: float) -> bool:
    limit = min(partner["service_area"]["radius_km"], get_settings().max_pickup_radius_km)
    return distance_km <= limit


def transport_cost_per_kg(distance_km: float) -> float:
    return round(distance_km * get_settings().transport_rate_per_kg_km, 5)


def matches_for(batch: dict, location: dict, partners: list[dict]) -> list[dict]:
    rows = []
    for p in partners:
        km = road_km(location, p["service_area"]["location"])
        issues = compatibility_issues(batch, p)
        in_area = within_service_area(p, km)
        if not in_area:
            issues.append("outside_service_area")
        if p["available_capacity_kg"] <= EPS_KG:
            issues.append("no_capacity")
        compatible = not issues
        rows.append(
            {
                "partner_id": p["partner_id"],
                "name": p["name"],
                "partner_type": p["partner_type"],
                "distance_km": km,
                "within_service_area": in_area,
                "compatible": compatible,
                "available_capacity_kg": p["available_capacity_kg"],
                "can_take_all": compatible and p["available_capacity_kg"] + EPS_KG >= batch["remaining_kg"],
                "estimated_cost_per_kg": (
                    round(transport_cost_per_kg(km) + p["processing_cost_per_kg"], 4) if in_area else None
                ),
                "issues": issues,
            }
        )
    rows.sort(key=lambda r: (not r["compatible"], r["estimated_cost_per_kg"] or float("inf"), r["distance_km"]))
    return rows
