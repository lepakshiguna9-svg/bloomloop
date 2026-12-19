"""
simulator.py — What-if scenario analysis for the BloomLoop optimizer.

The simulator patches a copy of the facility list (never mutating
originals) and re-runs the solver, then diffs the two results.

Usage
-----
    from optimization.simulator import simulate
    from optimization.models import SimulationScenario

    scenario = SimulationScenario(
        disabled_facility_ids=["facility-compost-1"],
        capacity_overrides={"facility-compost-2": 500.0},
    )
    sim_result = simulate(batches, facilities, transport_costs, scenario)
    print(sim_result.cost_delta)        # positive = scenario costs more
    print(sim_result.newly_unallocated) # batches displaced by the change
"""

from __future__ import annotations

import copy
from datetime import datetime, timezone

from optimization.models import (
    AllocationResult,
    RecoveryFacility,
    SimulationResult,
    SimulationScenario,
    TransportCost,
    UnallocatedBatch,
    WasteBatch,
)
from optimization.solver import solve


def _apply_scenario(
    facilities: list[RecoveryFacility],
    scenario: SimulationScenario,
) -> list[RecoveryFacility]:
    """Return a new facility list with the scenario patches applied.

    Original objects are never mutated — each facility is deep-copied
    before modification.
    """
    patched: list[RecoveryFacility] = []
    for facility in facilities:
        f = copy.deepcopy(facility)
        if f.id in scenario.disabled_facility_ids:
            f.is_available = False
        if f.id in scenario.capacity_overrides:
            f.capacity_kg = scenario.capacity_overrides[f.id]
        patched.append(f)
    return patched


def _find_newly_unallocated(
    baseline: AllocationResult,
    scenario: AllocationResult,
) -> list[UnallocatedBatch]:
    """Return batches that were allocated in baseline but not in scenario.

    For partially allocated batches, reports the *additional* unallocated
    quantity in the scenario vs the baseline.
    """
    # Build a map: batch_id → allocated_kg in each result
    def allocated_map(result: AllocationResult) -> dict[str, float]:
        m: dict[str, float] = {}
        for edge in result.allocations:
            m[edge.batch_id] = m.get(edge.batch_id, 0.0) + edge.quantity_kg
        return m

    baseline_alloc = allocated_map(baseline)
    scenario_alloc = allocated_map(scenario)

    newly_unallocated: list[UnallocatedBatch] = []
    all_batch_ids = set(baseline_alloc) | set(scenario_alloc)

    for batch_id in all_batch_ids:
        b_alloc = baseline_alloc.get(batch_id, 0.0)
        s_alloc = scenario_alloc.get(batch_id, 0.0)
        delta = b_alloc - s_alloc  # positive = was placed in baseline, not in scenario
        if delta > 1e-9:
            newly_unallocated.append(
                UnallocatedBatch(
                    batch_id=batch_id,
                    quantity_kg=round(delta, 6),
                    reason="capacity_exceeded",  # most likely reason for displacement
                )
            )

    return newly_unallocated


def simulate(
    batches: list[WasteBatch],
    facilities: list[RecoveryFacility],
    transport_costs: list[TransportCost],
    scenario: SimulationScenario,
    planning_horizon_end: datetime | None = None,
) -> SimulationResult:
    """Run baseline and scenario allocations and return a comparison.

    Parameters
    ----------
    batches:
        Waste batches for both runs.
    facilities:
        Original (unmodified) facility list; the scenario patch is applied
        to a deep copy.
    transport_costs:
        Cost matrix used for both runs.
    scenario:
        Which facilities to disable and/or which capacities to change.
    planning_horizon_end:
        Shared planning horizon for both runs.

    Returns
    -------
    SimulationResult containing baseline, scenario, cost_delta, and
    newly_unallocated.
    """
    if planning_horizon_end is None:
        planning_horizon_end = datetime.now(tz=timezone.utc)

    # --- Baseline run ---
    baseline: AllocationResult = solve(
        batches=batches,
        facilities=facilities,
        transport_costs=transport_costs,
        planning_horizon_end=planning_horizon_end,
    )

    # --- Scenario run ---
    patched_facilities = _apply_scenario(facilities, scenario)
    scenario_result: AllocationResult = solve(
        batches=batches,
        facilities=patched_facilities,
        transport_costs=transport_costs,
        planning_horizon_end=planning_horizon_end,
    )

    cost_delta = round(scenario_result.total_cost - baseline.total_cost, 6)
    newly_unallocated = _find_newly_unallocated(baseline, scenario_result)

    return SimulationResult(
        baseline=baseline,
        scenario=scenario_result,
        cost_delta=cost_delta,
        newly_unallocated=newly_unallocated,
    )
