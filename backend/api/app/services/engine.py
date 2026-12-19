"""Adapter for Member 1's optimization engine (`optimization` package).

This is the ONLY module that imports `optimization`. If the engine's API changes,
only this file needs updating. The package is located via:
  1. ENGINE_PATH (directory that contains `optimization/`), or
  2. the nearest parent directory of this file that contains `optimization/solver.py`
     (repo root locally; /var/task inside the Lambda bundle).
"""
from __future__ import annotations

import logging
import sys
from datetime import datetime
from pathlib import Path
from types import SimpleNamespace

from app.config import get_settings
from app.core.errors import ServiceUnavailable

log = logging.getLogger(__name__)
_engine: SimpleNamespace | None = None

# Backend-specific wording: we only emit transport costs inside partner service areas.
REASON_OVERRIDES = {
    "no_transport_cost": "No recovery partner's service area covers this venue",
}


def _candidate_paths() -> list[Path]:
    paths = []
    if get_settings().engine_path:
        paths.append(Path(get_settings().engine_path).resolve())
    here = Path(__file__).resolve()
    paths.extend(here.parents)
    paths.extend(p / ".engine" for p in here.parents)  # local copy, see backend/api/README.md
    return paths


def load_engine() -> SimpleNamespace:
    global _engine
    if _engine is not None:
        return _engine
    for path in _candidate_paths():
        if (path / "optimization" / "solver.py").is_file():
            if str(path) not in sys.path:
                sys.path.insert(0, str(path))
            break
    try:
        from optimization import models, reporter, simulator, solver
    except ImportError as exc:
        log.warning("optimization engine not importable", extra={"fields": {"error": str(exc)}})
        raise ServiceUnavailable(
            "Optimization engine is not installed in this deployment", code="engine_unavailable"
        ) from exc
    _engine = SimpleNamespace(models=models, solver=solver, simulator=simulator, reporter=reporter)
    return _engine


def engine_available() -> bool:
    try:
        load_engine()
        return True
    except ServiceUnavailable:
        return False


def to_engine_inputs(batches: list[dict], partners: list[dict], pairs: list[dict], venue_by_event: dict[str, str]):
    m = load_engine().models
    wb = [
        m.WasteBatch(
            id=b["batch_id"],
            flower_types=b["flower_types"],
            quantity_kg=b["remaining_kg"],
            condition=b["condition"],
            available_from=b["available_from"],
            available_until=b["available_until"],
            source_location=venue_by_event[b["event_id"]],
        )
        for b in batches
    ]
    rf = [
        m.RecoveryFacility(
            id=p["partner_id"],
            name=p["name"],
            accepted_flower_types=p.get("accepted_flowers") or [],
            accepted_conditions=p["accepted_conditions"],
            capacity_kg=p["available_capacity_kg"],
            processing_cost_per_kg=p["processing_cost_per_kg"],
            location=p["service_area"].get("label") or p.get("address") or p["name"],
            is_available=p["is_available"],
        )
        for p in partners
    ]
    tc = [
        m.TransportCost(batch_id=x["batch_id"], facility_id=x["partner_id"], cost_per_kg=x["cost_per_kg"])
        for x in pairs
    ]
    return wb, rf, tc


def solve(wb, rf, tc, horizon: datetime):
    e = load_engine()
    result = e.solver.solve(batches=wb, facilities=rf, transport_costs=tc, planning_horizon_end=horizon)
    report = e.reporter.build_report(result, wb)
    return result, report


def simulate(wb, rf, tc, horizon: datetime, disabled: list[str], overrides: dict[str, float]):
    e = load_engine()
    scenario = e.models.SimulationScenario(disabled_facility_ids=disabled, capacity_overrides=overrides)
    return e.simulator.simulate(wb, rf, tc, scenario, planning_horizon_end=horizon)


def reason_text(reason: str) -> str:
    if reason in REASON_OVERRIDES:
        return REASON_OVERRIDES[reason]
    return load_engine().reporter.REASON_LABELS.get(reason, reason)
