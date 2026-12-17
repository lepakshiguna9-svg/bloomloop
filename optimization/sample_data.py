"""
sample_data.py — A small realistic dataset for local testing and demos.

Run directly:
    python -m optimization.sample_data

Or import in a REPL:
    from optimization.sample_data import BATCHES, FACILITIES, TRANSPORT_COSTS, HORIZON
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

from optimization.models import (
    RecoveryFacility,
    TransportCost,
    WasteBatch,
)

# ---------------------------------------------------------------------------
# Reference time
# ---------------------------------------------------------------------------

NOW = datetime(2026, 6, 15, 8, 0, 0, tzinfo=timezone.utc)
# HORIZON is the planning_horizon_end passed to solve().
# Batches with available_until < HORIZON are excluded as "past deadline".
# Setting HORIZON == NOW means: include all batches that are still alive
# at the start of this planning run.
HORIZON = NOW

# ---------------------------------------------------------------------------
# Waste batches
# ---------------------------------------------------------------------------

BATCHES: list[WasteBatch] = [
    WasteBatch(
        id="batch-rose-fresh-01",
        flower_types=["rose"],
        quantity_kg=50.0,
        condition="fresh",
        available_from=NOW,
        available_until=NOW + timedelta(hours=12),
        source_location="Bangalore Central Market",
    ),
    WasteBatch(
        id="batch-lily-wilting-01",
        flower_types=["lily", "carnation"],
        quantity_kg=30.0,
        condition="wilting",
        available_from=NOW,
        available_until=NOW + timedelta(hours=18),
        source_location="Mysore Flower Exchange",
    ),
    WasteBatch(
        id="batch-mixed-dried-01",
        flower_types=["rose", "marigold", "jasmine"],
        quantity_kg=20.0,
        condition="dried",
        available_from=NOW,
        available_until=NOW + timedelta(hours=24),
        source_location="Hosur Road Florist Hub",
    ),
    WasteBatch(
        id="batch-damaged-01",
        flower_types=["rose"],
        quantity_kg=15.0,
        condition="damaged",
        available_from=NOW,
        available_until=NOW + timedelta(hours=6),
        source_location="Koramangala Boutique",
    ),
]

# ---------------------------------------------------------------------------
# Recovery facilities
# ---------------------------------------------------------------------------

FACILITIES: list[RecoveryFacility] = [
    RecoveryFacility(
        id="facility-compost-01",
        name="GreenCycle Composting Unit",
        accepted_flower_types=[],           # accepts all flower types
        accepted_conditions=["fresh", "wilting", "dried", "damaged"],
        capacity_kg=60.0,
        processing_cost_per_kg=0.80,
        location="Electronic City, Bangalore",
        is_available=True,
    ),
    RecoveryFacility(
        id="facility-biogas-01",
        name="FloraGas Biodigester",
        accepted_flower_types=["rose", "lily", "carnation"],
        accepted_conditions=["fresh", "wilting"],
        capacity_kg=40.0,
        processing_cost_per_kg=1.20,
        location="Peenya Industrial Area",
        is_available=True,
    ),
    RecoveryFacility(
        id="facility-potpourri-01",
        name="Artisan Dried Blends Co.",
        accepted_flower_types=["rose", "marigold", "jasmine", "lavender"],
        accepted_conditions=["dried"],
        capacity_kg=25.0,
        processing_cost_per_kg=2.50,
        location="Indiranagar Craft Zone",
        is_available=True,
    ),
    RecoveryFacility(
        id="facility-vermicompost-01",
        name="EarthWorm Vermicompost Farm",
        accepted_flower_types=[],           # accepts all
        accepted_conditions=["wilting", "dried", "damaged"],
        capacity_kg=30.0,
        processing_cost_per_kg=0.60,
        location="Whitefield Agri-Park",
        is_available=True,
    ),
]

# ---------------------------------------------------------------------------
# Transport costs (pre-computed by the calling backend)
# Note: not every (batch, facility) pair has a cost — missing pairs are
# simply ineligible for allocation, as per the engineering requirements.
# ---------------------------------------------------------------------------

TRANSPORT_COSTS: list[TransportCost] = [
    # batch-rose-fresh-01
    TransportCost(batch_id="batch-rose-fresh-01", facility_id="facility-compost-01",     cost_per_kg=0.50),
    TransportCost(batch_id="batch-rose-fresh-01", facility_id="facility-biogas-01",      cost_per_kg=0.80),
    TransportCost(batch_id="batch-rose-fresh-01", facility_id="facility-vermicompost-01", cost_per_kg=1.20),

    # batch-lily-wilting-01
    TransportCost(batch_id="batch-lily-wilting-01", facility_id="facility-compost-01",     cost_per_kg=0.60),
    TransportCost(batch_id="batch-lily-wilting-01", facility_id="facility-biogas-01",      cost_per_kg=0.70),
    TransportCost(batch_id="batch-lily-wilting-01", facility_id="facility-vermicompost-01", cost_per_kg=0.90),

    # batch-mixed-dried-01
    TransportCost(batch_id="batch-mixed-dried-01", facility_id="facility-compost-01",    cost_per_kg=0.55),
    TransportCost(batch_id="batch-mixed-dried-01", facility_id="facility-potpourri-01",  cost_per_kg=1.00),
    TransportCost(batch_id="batch-mixed-dried-01", facility_id="facility-vermicompost-01", cost_per_kg=0.75),

    # batch-damaged-01 (only compatible with compost and vermicompost due to condition)
    TransportCost(batch_id="batch-damaged-01", facility_id="facility-compost-01",        cost_per_kg=0.40),
    TransportCost(batch_id="batch-damaged-01", facility_id="facility-vermicompost-01",   cost_per_kg=1.10),
]


# ---------------------------------------------------------------------------
# Demo runner
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    from optimization.reporter import build_report, format_report_text
    from optimization.simulator import simulate
    from optimization.solver import solve
    from optimization.models import SimulationScenario

    print("=== BloomLoop Sample Run ===\n")

    # Pass the sample dataset's own HORIZON so batches aren't treated as expired.
    result = solve(BATCHES, FACILITIES, TRANSPORT_COSTS, HORIZON)
    report = build_report(result, BATCHES)
    print(format_report_text(report))

    print("\n=== Simulation: FloraGas Biodigester goes offline ===\n")
    scenario = SimulationScenario(disabled_facility_ids=["facility-biogas-01"])
    sim = simulate(BATCHES, FACILITIES, TRANSPORT_COSTS, scenario, HORIZON)
    print(f"Cost delta      : {sim.cost_delta:+.4f} (positive = more expensive)")
    print(f"Newly unallocated batches: {len(sim.newly_unallocated)}")
    for u in sim.newly_unallocated:
        print(f"  [{u.batch_id}] {u.quantity_kg:.3f} kg displaced")
