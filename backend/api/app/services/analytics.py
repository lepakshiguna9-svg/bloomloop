"""BloomImpact — sustainability metrics, scoped by role.

Reads use scans; fine for hackathon-scale data (thousands of items).
"""
from __future__ import annotations

from collections import defaultdict
from datetime import date

from app.auth import CurrentUser
from app.config import get_settings
from app.core.util import round_kg
from app.db import get_db
from app.domain import COLLECTION_STATUSES, EVENT_ROLES
from app.services import events as event_svc
from app.services.partners import my_collector


def _forecast_accuracy(events: list[dict]) -> float | None:
    scores = [
        max(0.0, 100.0 - abs(e["estimated_waste_kg"] - e["actual_waste_kg"]) / e["actual_waste_kg"] * 100.0)
        for e in events
        if e.get("actual_waste_kg", 0) > 0
    ]
    return round(sum(scores) / len(scores), 1) if scores else None


def _metrics(events: list[dict], batches: list[dict], collections: list[dict], records: list[dict], partners: dict) -> dict:
    live = [c for c in collections if c["status"] != "cancelled"]
    declared = sum(b["quantity_kg"] for b in batches if b["status"] != "cancelled")
    processed = sum(r["processed_kg"] for r in records)
    by_output: dict[str, float] = defaultdict(float)
    by_partner_type: dict[str, float] = defaultdict(float)
    for r in records:
        by_output[r["output_type"]] += r["processed_kg"]
        ptype = (partners.get(r["partner_id"]) or {}).get("partner_type", "unknown")
        by_partner_type[ptype] += r["processed_kg"]
    factors = get_settings().co2e_factors
    co2e = round_kg(sum(kg * factors.get(t, 0.0) for t, kg in by_partner_type.items())) if factors else None
    status_counts = {s: 0 for s in COLLECTION_STATUSES}
    for c in collections:
        status_counts[c["status"]] += 1
    received_by_partner: dict[str, float] = defaultdict(float)
    for c in live:
        received_by_partner[c["partner_id"]] += c.get("received_kg") or 0.0
    return {
        "events": len(events),
        "estimated_waste_kg": round_kg(sum(e["estimated_waste_kg"] for e in events)),
        "declared_kg": round_kg(declared),
        "allocated_kg": round_kg(sum(c["quantity_kg"] for c in live)),
        "collected_kg": round_kg(sum(c.get("collected_kg") or 0.0 for c in live)),
        "received_kg": round_kg(sum(c.get("received_kg") or 0.0 for c in live)),
        "processed_kg": round_kg(processed),
        "verified_kg": round_kg(sum(r["processed_kg"] for r in records if r.get("verified"))),
        "recovery_rate_pct": round(processed / declared * 100.0, 1) if declared else 0.0,
        "forecast_accuracy_pct": _forecast_accuracy(events),
        "by_output_type": {k: round_kg(v) for k, v in by_output.items()},
        "by_partner_type": {k: round_kg(v) for k, v in by_partner_type.items()},
        "collections_by_status": status_counts,
        "partner_utilization": [
            {
                "partner_id": pid,
                "name": (partners.get(pid) or {}).get("name"),
                "received_kg": round_kg(kg),
                "capacity_kg": (partners.get(pid) or {}).get("capacity_kg"),
            }
            for pid, kg in sorted(received_by_partner.items())
        ],
        "co2e_avoided_kg": co2e,
        "co2e_note": None if factors else "CO2e factors not configured (CO2E_FACTORS_JSON)",
    }


def summary(user: CurrentUser, date_from: date | None, date_to: date | None) -> dict:
    db = get_db()
    events = [
        e for e in db.scan("events")
        if (not date_from or e["date"] >= date_from.isoformat()) and (not date_to or e["date"] <= date_to.isoformat())
    ]
    collections = db.scan("collections")
    if user.is_admin:
        scope = "global"
    elif user.role in EVENT_ROLES:
        scope = "my_events"
        events = [e for e in events if e["owner_id"] == user.user_id]
    elif user.role == "recycler":
        scope = "my_partners"
        collections = [c for c in collections if c.get("partner_owner_id") == user.user_id]
    else:
        scope = "my_collections"
        me = my_collector(user)
        collections = [c for c in collections if me and c.get("collector_id") == me["collector_id"]]

    event_ids = {e["event_id"] for e in events}
    collections = [c for c in collections if c["event_id"] in event_ids]
    if scope in ("my_partners", "my_collections"):
        event_ids = {c["event_id"] for c in collections}
        events = [e for e in events if e["event_id"] in event_ids]
        batch_ids = {c["batch_id"] for c in collections}
        batches = [b for b in db.scan("batches") if b["batch_id"] in batch_ids]
    else:
        batches = [b for b in db.scan("batches") if b["event_id"] in event_ids]
    collection_ids = {c["collection_id"] for c in collections}
    records = [r for r in db.scan("recovery_records") if r["collection_id"] in collection_ids]
    partners = {p["partner_id"]: p for p in db.scan("partners")}
    return {
        "scope": scope,
        "period": {"from": date_from, "to": date_to},
        **_metrics(events, batches, collections, records, partners),
    }


def event_impact(user: CurrentUser, event_id: str) -> dict:
    event = event_svc.get(user, event_id)
    db = get_db()
    batches = db.query("batches", "by_event", event_id)
    collections = db.query("collections", "by_event", event_id)
    ids = {c["collection_id"] for c in collections}
    records = [r for r in db.scan("recovery_records") if r["collection_id"] in ids]
    partners = {p["partner_id"]: p for p in db.scan("partners")}
    return {
        "event_id": event_id,
        "name": event["name"],
        "date": event["date"],
        **_metrics([event], batches, collections, records, partners),
        "collections": [
            {
                "collection_id": c["collection_id"],
                "batch_id": c["batch_id"],
                "partner": (partners.get(c["partner_id"]) or {}).get("name"),
                "status": c["status"],
                "quantity_kg": c["quantity_kg"],
                "collected_kg": c.get("collected_kg"),
                "received_kg": c.get("received_kg"),
            }
            for c in collections
        ],
    }
