"""BloomOptimize / BloomSimulator orchestration.

preview: select open batches + partners with capacity, compute transport costs,
         call the engine, return the plan (stored as a run, nothing else changes).
commit:  as preview, then for each allocation edge atomically
         [decrement batch.remaining_kg, decrement partner.available_capacity_kg,
          create collection, (optionally) bump assigned collector] with versioned writes.
         Edges that lose a race are reported in `conflicts`, never double-booked.
"""
from __future__ import annotations

import logging
from dataclasses import asdict

from app.core.errors import Unprocessable
from app.core.util import EPS_KG, new_id, round_kg, utcnow
from app.db import ConditionFailed, Write, get_db
from app.domain import OPEN_BATCH_STATUSES
from app.services import batches as batch_svc
from app.services import engine, matching, notify
from app.services.collections import pick_collector
from app.services.common import history, iso, load, new_item, parse_iso, save

log = logging.getLogger(__name__)


# --- Input selection ---------------------------------------------------------

def _select_batches(batch_ids: list[str] | None) -> tuple[list[dict], list[dict]]:
    db = get_db()
    if batch_ids:
        rows = [b for b in (db.get("batches", i) for i in dict.fromkeys(batch_ids)) if b]
        missing = set(batch_ids) - {b["batch_id"] for b in rows}
        if missing:
            raise Unprocessable(f"Unknown batch ids: {sorted(missing)}")
    else:
        rows = [b for s in OPEN_BATCH_STATUSES for b in db.query("batches", "by_status", s)]
    selected, skipped = [], []
    for b in rows:
        b = batch_svc.expire_if_due(b)
        if b["status"] in OPEN_BATCH_STATUSES and b["remaining_kg"] > EPS_KG:
            selected.append(b)
        else:
            skipped.append({"batch_id": b["batch_id"], "status": b["status"]})
    return selected, skipped


def _prepare(batch_ids: list[str] | None, include_partner_ids: set[str] = frozenset()):
    batches, skipped_batches = _select_batches(batch_ids)
    events = {eid: load("events", eid, "Event") for eid in {b["event_id"] for b in batches}}
    partners, skipped_partners, unverified_partners = [], [], []
    for p in get_db().scan("partners"):
        if not p.get("is_verified"):  # unvetted registrations never receive waste
            unverified_partners.append(p["partner_id"])
            continue
        if (p["is_available"] and p["available_capacity_kg"] > EPS_KG) or (
            p["partner_id"] in include_partner_ids and p["available_capacity_kg"] > EPS_KG
        ):
            partners.append(p)
        else:
            skipped_partners.append(p["partner_id"])
    pairs, distance = [], {}
    for b in batches:
        loc = events[b["event_id"]]["location"]
        for p in partners:
            km = matching.road_km(loc, p["service_area"]["location"])
            if matching.within_service_area(p, km):
                distance[(b["batch_id"], p["partner_id"])] = km
                pairs.append(
                    {"batch_id": b["batch_id"], "partner_id": p["partner_id"], "cost_per_kg": matching.transport_cost_per_kg(km)}
                )
    summary = {
        "batches": len(batches),
        "batch_kg": round_kg(sum(b["remaining_kg"] for b in batches)),
        "partners": len(partners),
        "partner_capacity_kg": round_kg(sum(p["available_capacity_kg"] for p in partners)),
        "transport_pairs": len(pairs),
        "skipped_batches": skipped_batches,
        "skipped_partners_unavailable_or_full": skipped_partners,
        "skipped_partners_unverified": unverified_partners,
    }
    return batches, events, partners, pairs, distance, summary


def _edges_out(result, distance) -> list[dict]:
    return [
        {
            "batch_id": a.batch_id,
            "partner_id": a.facility_id,
            "quantity_kg": round_kg(a.quantity_kg),
            "distance_km": distance.get((a.batch_id, a.facility_id), 0.0),
            "transport_cost": round(a.transport_cost, 2),
            "processing_cost": round(a.processing_cost, 2),
        }
        for a in result.allocations
        if a.quantity_kg > EPS_KG
    ]


def _unallocated_out(result) -> list[dict]:
    return [
        {
            "batch_id": u.batch_id,
            "quantity_kg": round_kg(u.quantity_kg),
            "reason": u.reason,
            "reason_text": engine.reason_text(u.reason),
        }
        for u in result.unallocated_batches
        if u.quantity_kg > EPS_KG
    ]


# --- Commit ------------------------------------------------------------------

def _commit_edge(edge: dict, run_id: str, events: dict, collectors: dict[str, dict], auto_assign: bool, by: str):
    """Returns (collection, None) or (None, conflict_reason)."""
    db = get_db()
    q = edge["quantity_kg"]
    for _attempt in range(3):
        batch = db.get("batches", edge["batch_id"])
        partner = db.get("partners", edge["partner_id"])
        if not batch or batch["status"] not in OPEN_BATCH_STATUSES or batch["remaining_kg"] + EPS_KG < q:
            return None, "batch_no_longer_available"
        if not partner or not partner["is_available"] or partner["available_capacity_kg"] + EPS_KG < q:
            return None, "partner_capacity_changed"
        event = events[batch["event_id"]]
        now = utcnow()
        window_start = max(now, parse_iso(batch["available_from"]))

        batch["remaining_kg"] = round_kg(max(0.0, batch["remaining_kg"] - q))
        batch["status"] = "allocated" if batch["remaining_kg"] <= EPS_KG else "partially_allocated"
        if batch["status"] == "allocated":
            batch["remaining_kg"] = 0.0
            batch["last_unallocated_reason"] = None
        batch["updated_at"] = iso()
        partner["available_capacity_kg"] = round_kg(max(0.0, partner["available_capacity_kg"] - q))
        partner["updated_at"] = iso()

        collection = new_item(
            collection_id=new_id("col"),
            run_id=run_id,
            batch_id=batch["batch_id"],
            event_id=batch["event_id"],
            organizer_id=batch["owner_id"],
            partner_id=partner["partner_id"],
            partner_owner_id=partner["owner_id"],
            status="pending_assignment",
            quantity_kg=q,
            window_start=iso(window_start),
            window_end=batch["available_until"],
            pickup_location={"label": event["venue"], **event["location"]},
            dropoff_location={"label": partner["name"], **partner["service_area"]["location"]},
            distance_km=edge["distance_km"],
            estimated_transport_cost=edge["transport_cost"],
            estimated_processing_cost=edge["processing_cost"],
            evidence=[],
            history=[history("pending_assignment", by, f"allocation run {run_id}")],
        )
        writes = [Write("batches", batch), Write("partners", partner), Write("collections", collection)]
        chosen = pick_collector(collection["pickup_location"], q, list(collectors.values())) if auto_assign else None
        if chosen:
            chosen = {**chosen, "active_collections": chosen.get("active_collections", 0) + 1, "updated_at": iso()}
            collection["collector_id"] = chosen["collector_id"]
            collection["collector_owner_id"] = chosen["owner_id"]
            collection["status"] = "scheduled"
            collection["history"].append(history("scheduled", by, "auto-assigned"))
            writes.append(Write("collectors", chosen))
        try:
            versions = db.transact(writes)
        except ConditionFailed:
            for cid in list(collectors):
                fresh = db.get("collectors", cid)
                if fresh:
                    collectors[cid] = fresh
            continue
        collection["version"] = versions[2]
        if chosen:
            chosen["version"] = versions[3]
            collectors[chosen["collector_id"]] = chosen
        return collection, None
    return None, "concurrent_update"


def _record_unallocated_reasons(unallocated: list[dict]) -> None:
    for u in unallocated:
        try:
            b = load("batches", u["batch_id"], "Batch")
            if b.get("last_unallocated_reason") != u["reason"]:
                b["last_unallocated_reason"] = u["reason"]
                save("batches", b)
        except Exception:  # noqa: BLE001 - informational only
            log.warning("could not record unallocated reason", extra={"fields": u})


# --- Public API --------------------------------------------------------------

def run(user_id: str, mode: str, batch_ids: list[str] | None = None, auto_assign: bool = True) -> dict:
    engine.load_engine()  # fail fast with 503 if missing
    batches, events, partners, pairs, distance, summary = _prepare(batch_ids)
    now = utcnow()
    run_id = new_id("run")
    allocations: list[dict] = []
    unallocated: list[dict] = []
    report: dict = {}
    solver_status = "empty"
    if batches and partners:
        wb, rf, tc = engine.to_engine_inputs(batches, partners, pairs, {k: v["venue"] for k, v in events.items()})
        result, rep = engine.solve(wb, rf, tc, now)
        allocations, unallocated = _edges_out(result, distance), _unallocated_out(result)
        report, solver_status = asdict(rep), result.solver_status
    elif batches:
        unallocated = [
            {"batch_id": b["batch_id"], "quantity_kg": b["remaining_kg"], "reason": "no_compatible_facility",
             "reason_text": "No recovery partner currently has available capacity"}
            for b in batches
        ]

    collection_ids, conflicts = [], []
    if mode == "commit":
        collectors = {c["collector_id"]: c for c in get_db().scan("collectors")}
        for edge in allocations:
            col, reason = _commit_edge(edge, run_id, events, collectors, auto_assign, user_id)
            if col:
                collection_ids.append(col["collection_id"])
            else:
                conflicts.append({k: edge[k] for k in ("batch_id", "partner_id", "quantity_kg")} | {"reason": reason})
        _record_unallocated_reasons(unallocated)

    record = new_item(
        run_id=run_id,
        kind="run",
        mode=mode,
        triggered_by=user_id,
        solver_status=solver_status,
        input_summary=summary,
        allocations=allocations,
        unallocated=unallocated,
        report=report,
        collection_ids=collection_ids,
        conflicts=conflicts,
    )
    save("allocation_runs", record)
    if mode == "commit":
        pending = sum(
            1 for cid in collection_ids if (get_db().get("collections", cid) or {}).get("status") == "pending_assignment"
        )
        notify.publish(
            "allocation.committed",
            f"Allocation run: {len(collection_ids)} collections planned",
            {"run_id": run_id, "collections": len(collection_ids), "awaiting_collector": pending,
             "allocated_kg": report.get("total_allocated_kg", 0), "unallocated_kg": report.get("total_unallocated_kg", 0),
             "conflicts": len(conflicts)},
        )
    return record


def list_runs() -> list[dict]:
    return get_db().query("allocation_runs", "by_kind", "run", descending=True)


def get_run(run_id: str) -> dict:
    return load("allocation_runs", run_id, "Allocation run")


def _plan(result, distance) -> dict:
    allocs = _edges_out(result, distance)
    return {
        "solver_status": result.solver_status,
        "total_cost": round(result.total_cost, 2),
        "allocated_kg": round_kg(sum(a["quantity_kg"] for a in allocs)),
        "unallocated_kg": round_kg(sum(u.quantity_kg for u in result.unallocated_batches)),
        "allocations": allocs,
    }


def simulate(disabled: list[str], overrides: dict[str, float], batch_ids: list[str] | None) -> dict:
    engine.load_engine()
    batches, events, partners, pairs, distance, _ = _prepare(batch_ids, include_partner_ids=set(overrides))
    unknown = (set(disabled) | set(overrides)) - {p["partner_id"] for p in get_db().scan("partners")}
    if unknown:
        raise Unprocessable(f"Unknown partner ids: {sorted(unknown)}")
    if not batches or not partners:
        raise Unprocessable("Nothing to simulate: no open batches or no partners with capacity")
    wb, rf, tc = engine.to_engine_inputs(batches, partners, pairs, {k: v["venue"] for k, v in events.items()})
    sim = engine.simulate(wb, rf, tc, utcnow(), disabled, overrides)
    return {
        "baseline": _plan(sim.baseline, distance),
        "scenario": _plan(sim.scenario, distance),
        "cost_delta": round(sim.cost_delta, 2),
        "newly_unallocated": [
            {"batch_id": u.batch_id, "quantity_kg": round_kg(u.quantity_kg), "reason": u.reason,
             "reason_text": engine.reason_text(u.reason)}
            for u in sim.newly_unallocated
        ],
    }
