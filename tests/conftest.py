"""
Shared pytest fixtures for the BloomLoop optimization test suite.

All datetimes are UTC-aware.  The planning_horizon_end fixture is set
one day ahead of batch available_from so every batch is "active" by
default; individual tests override it when testing deadline exclusion.
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

import pytest

from optimization.models import (
    RecoveryFacility,
    SimulationScenario,
    TransportCost,
    WasteBatch,
)

# ---------------------------------------------------------------------------
# Shared time reference
# ---------------------------------------------------------------------------

NOW = datetime(2026, 1, 1, 12, 0, 0, tzinfo=timezone.utc)
# HORIZON is used as planning_horizon_end in solve().
# Batches are excluded when available_until < planning_horizon_end, so
# HORIZON must be <= the default batch available_until (NOW + 24h).
# Using NOW means "plan from right now" — all batches that expire after
# NOW are considered active.
HORIZON = NOW
PAST = NOW - timedelta(hours=1)       # one hour before NOW


# ---------------------------------------------------------------------------
# Minimal valid WasteBatch factory
# ---------------------------------------------------------------------------

def make_batch(
    batch_id: str,
    flower_types: list[str] | None = None,
    quantity_kg: float = 10.0,
    condition: str = "fresh",
    available_from: datetime | None = None,
    available_until: datetime | None = None,
    source_location: str = "City A",
) -> WasteBatch:
    return WasteBatch(
        id=batch_id,
        flower_types=flower_types or ["rose"],
        quantity_kg=quantity_kg,
        condition=condition,
        available_from=available_from or NOW,
        available_until=available_until or (NOW + timedelta(hours=24)),
        source_location=source_location,
    )


def make_facility(
    facility_id: str,
    accepted_flower_types: list[str] | None = None,
    accepted_conditions: list[str] | None = None,
    capacity_kg: float = 100.0,
    processing_cost_per_kg: float = 1.0,
    location: str = "City B",
    is_available: bool = True,
) -> RecoveryFacility:
    kwargs: dict = dict(
        id=facility_id,
        name=f"Facility {facility_id}",
        capacity_kg=capacity_kg,
        processing_cost_per_kg=processing_cost_per_kg,
        location=location,
        is_available=is_available,
    )
    if accepted_flower_types is not None:
        kwargs["accepted_flower_types"] = accepted_flower_types
    if accepted_conditions is not None:
        kwargs["accepted_conditions"] = accepted_conditions
    return RecoveryFacility(**kwargs)


def make_tc(batch_id: str, facility_id: str, cost_per_kg: float = 2.0) -> TransportCost:
    return TransportCost(
        batch_id=batch_id,
        facility_id=facility_id,
        cost_per_kg=cost_per_kg,
    )
