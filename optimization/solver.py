"""
solver.py — Minimum-cost flow solver for BloomLoop waste allocation.

Algorithm
---------
NetworkX implements successive shortest paths (SSP) for min_cost_flow,
which runs in O(V * E * log V) time where V = nodes and E = edges.

For typical BloomLoop inputs (tens of batches, dozens of facilities),
this is effectively instantaneous.  For very large inputs (hundreds of
batches × hundreds of facilities), consider switching to scipy.sparse
linear programming or OR-Tools if runtime becomes a concern.

Determinism
-----------
Given identical inputs, build_flow_network produces the same graph
(dicts preserve insertion order in Python 3.7+), and NetworkX SSP is
deterministic, so solve() always returns the same result for the same
inputs.
"""

from __future__ import annotations

import logging
from datetime import datetime, timezone

import networkx as nx

from optimization.graph import (
    DUMP_PENALTY,
    GRAMS_PER_KG,
    SOURCE_NODE,
    SINK_NODE,
    GraphBuildResult,
    _batch_node,
    _facility_node,
    _grams_to_kg,
    _int_cost_to_float,
    build_flow_network,
)
from optimization.models import (
    AllocationEdge,
    AllocationResult,
    RecoveryFacility,
    TransportCost,
    UnallocatedBatch,
    WasteBatch,
)

log = logging.getLogger(__name__)


def solve(
    batches: list[WasteBatch],
    facilities: list[RecoveryFacility],
    transport_costs: list[TransportCost],
    planning_horizon_end: datetime | None = None,
) -> AllocationResult:
    """Run minimum-cost flow allocation and return the full result.

    Parameters
    ----------
    batches:
        Waste batches available for allocation.
    facilities:
        Recovery facilities to allocate to.
    transport_costs:
        Pre-computed cost matrix; only (batch, facility) pairs present
        here are eligible for allocation.  The solver never invents costs.
    planning_horizon_end:
        Batches with available_until before this time are excluded.
        Defaults to now (UTC) if not provided.

    Returns
    -------
    AllocationResult with allocations, unallocated batches, total cost,
    and solver status.
    """
    if planning_horizon_end is None:
        planning_horizon_end = datetime.now(tz=timezone.utc)

    # --- Early exit for empty inputs ---
    if not batches or not facilities:
        unallocated = [
            UnallocatedBatch(
                batch_id=b.id,
                quantity_kg=b.quantity_kg,
                reason="no_compatible_facility",
            )
            for b in batches
        ]
        return AllocationResult(
            allocations=[],
            unallocated_batches=unallocated,
            total_cost=0.0,
            solver_status="empty",
        )

    # --- Identify past-deadline batches before graph build ---
    deadline_batches: list[WasteBatch] = []
    active_batches: list[WasteBatch] = []
    for b in batches:
        if b.available_until < planning_horizon_end:
            deadline_batches.append(b)
        else:
            active_batches.append(b)

    # --- Build the flow network ---
    build_result: GraphBuildResult = build_flow_network(
        active_batches, facilities, transport_costs, planning_horizon_end
    )
    G = build_result.graph

    # --- Run min-cost flow ---
    try:
        flow_dict: dict[str, dict[str, int]] = nx.min_cost_flow(G)
    except nx.NetworkXUnfeasible:
        # This should not happen because dump edges guarantee feasibility,
        # but handle it defensively.
        log.warning("MCF returned infeasible despite dump edges — returning all unallocated")
        all_unallocated = [
            UnallocatedBatch(
                batch_id=b.id,
                quantity_kg=b.quantity_kg,
                reason="no_compatible_facility",
            )
            for b in batches
        ]
        return AllocationResult(
            allocations=[],
            unallocated_batches=all_unallocated,
            total_cost=0.0,
            solver_status="partial",
        )

    # --- Build a quick lookup: (batch_id, facility_id) → cost_per_kg ---
    tc_index: dict[tuple[str, str], float] = {
        (tc.batch_id, tc.facility_id): tc.cost_per_kg for tc in transport_costs
    }
    proc_index: dict[str, float] = {f.id: f.processing_cost_per_kg for f in facilities}

    # --- Extract allocations from flow ---
    allocations: list[AllocationEdge] = []
    allocated_grams: dict[str, int] = {}  # batch_id → grams allocated

    for b in active_batches:
        b_node = _batch_node(b.id)
        if b_node not in flow_dict:
            continue
        for target_node, flow_grams in flow_dict[b_node].items():
            if flow_grams <= 0:
                continue
            if target_node == SINK_NODE:
                # Dump edge — will be reported as unallocated below
                continue
            if not target_node.startswith("f:"):
                continue

            facility_id = target_node[2:]  # strip "f:" prefix
            quantity_kg = _grams_to_kg(flow_grams)

            transport_cost_per_kg = tc_index.get((b.id, facility_id), 0.0)
            processing_cost_per_kg = proc_index.get(facility_id, 0.0)

            allocations.append(
                AllocationEdge(
                    batch_id=b.id,
                    facility_id=facility_id,
                    quantity_kg=quantity_kg,
                    transport_cost=round(transport_cost_per_kg * quantity_kg, 6),
                    processing_cost=round(processing_cost_per_kg * quantity_kg, 6),
                )
            )
            allocated_grams[b.id] = allocated_grams.get(b.id, 0) + flow_grams

    # --- Identify unallocated quantities ---
    unallocated: list[UnallocatedBatch] = []

    # Past-deadline batches
    for b in deadline_batches:
        unallocated.append(
            UnallocatedBatch(
                batch_id=b.id,
                quantity_kg=b.quantity_kg,
                reason="past_deadline",
            )
        )

    # Active batches that went through dump edges or had no facility edges
    for b in active_batches:
        supply_grams = build_result.batch_supply_grams.get(b.id, 0)
        placed_grams = allocated_grams.get(b.id, 0)
        leftover_grams = supply_grams - placed_grams

        if leftover_grams > 0:
            leftover_kg = _grams_to_kg(leftover_grams)

            if b.id in build_result.dump_batches:
                reason: str = "no_compatible_facility"
            else:
                # Had facility edges but capacity was exhausted
                reason = "capacity_exceeded"

            unallocated.append(
                UnallocatedBatch(
                    batch_id=b.id,
                    quantity_kg=leftover_kg,
                    reason=reason,
                )
            )

    # Batches that had no transport cost entries at all
    batch_in_graph = set(build_result.batch_supply_grams.keys())
    for b in active_batches:
        if b.id not in batch_in_graph:
            # Skipped during graph build due to past deadline (handled above)
            continue
        # Check if any transport cost was supplied for this batch
        has_any_tc = any(tc.batch_id == b.id for tc in transport_costs)
        if not has_any_tc:
            # Already reported via dump_batches path, but mark reason clearly
            # Update reason if it was already added
            for entry in unallocated:
                if entry.batch_id == b.id:
                    # Override reason to be more specific
                    unallocated.remove(entry)
                    unallocated.append(
                        UnallocatedBatch(
                            batch_id=b.id,
                            quantity_kg=entry.quantity_kg,
                            reason="no_transport_cost",
                        )
                    )
                    break

    # --- Compute total cost (excluding dump penalties) ---
    total_cost = sum(a.transport_cost + a.processing_cost for a in allocations)

    # --- Determine solver status ---
    if unallocated:
        status = "partial"
    elif not allocations and not unallocated:
        status = "empty"
    else:
        status = "optimal"

    return AllocationResult(
        allocations=allocations,
        unallocated_batches=unallocated,
        total_cost=round(total_cost, 6),
        solver_status=status,
    )
