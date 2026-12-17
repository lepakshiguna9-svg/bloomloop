"""
graph.py — NetworkX flow network construction for the BloomLoop optimizer.

Network topology
----------------

    S (source)
     │
     │  one edge per batch
     │  capacity = batch_grams, cost = 0
     ▼
    batch nodes  [b:<batch_id>]
     │
     │  one edge per compatible (batch, facility) pair
     │  capacity = min(batch_grams, facility_grams)
     │  cost     = (transport_cost_per_kg + processing_cost_per_kg) scaled to int
     ▼
    facility nodes  [f:<facility_id>]
     │
     │  one edge per facility → sink
     │  capacity = facility_grams, cost = 0
     ▼
    T (sink)

Penalty (dump) path
-------------------
Every batch node also has a high-penalty edge directly to the sink so that
the solver always finds a feasible solution. Batches routed through these
dump edges are reported as unallocated.

Unit scaling
------------
Quantities  : kg (float) → grams (int)   factor = 1_000
Costs       : cost/kg (float) → int      factor = COST_SCALE = 100_000
              (preserves 5 decimal places of cost precision)
"""

from __future__ import annotations

from datetime import datetime
from typing import NamedTuple

import networkx as nx

from optimization.models import (
    RecoveryFacility,
    TransportCost,
    WasteBatch,
)

# ---------------------------------------------------------------------------
# Scaling constants
# ---------------------------------------------------------------------------

GRAMS_PER_KG: int = 1_000
"""Convert kg to grams. Keep as int to avoid float accumulation."""

COST_SCALE: int = 100_000
"""Multiply cost/kg by this before casting to int.
   Preserves 5 decimal places; e.g. cost 0.00123 → 123."""

DUMP_PENALTY: int = 10_000_000_000
"""Penalty cost assigned to the dump (unallocated) edge.
   Must be larger than any realistic sum of transport + processing costs
   so the solver only routes through dump edges as a last resort."""

SOURCE_NODE = "__source__"
SINK_NODE = "__sink__"


def _batch_node(batch_id: str) -> str:
    return f"b:{batch_id}"


def _facility_node(facility_id: str) -> str:
    return f"f:{facility_id}"


def _dump_node(batch_id: str) -> str:
    return f"dump:{batch_id}"


# ---------------------------------------------------------------------------
# Compatibility check
# ---------------------------------------------------------------------------


def _is_compatible(batch: WasteBatch, facility: RecoveryFacility) -> bool:
    """Return True if the facility can accept this batch.

    Rules:
    1. Facility must be available.
    2. Batch condition must be in facility's accepted_conditions.
    3. At least one of the batch's flower types must be in
       facility.accepted_flower_types (unless that list is empty,
       meaning the facility accepts all types).
    """
    if not facility.is_available:
        return False
    if batch.condition not in facility.accepted_conditions:
        return False
    if facility.accepted_flower_types:
        # facility has restrictions — check intersection
        if not any(ft in facility.accepted_flower_types for ft in batch.flower_types):
            return False
    return True


# ---------------------------------------------------------------------------
# Build helpers
# ---------------------------------------------------------------------------


class GraphBuildResult(NamedTuple):
    graph: nx.DiGraph
    batch_supply_grams: dict[str, int]
    """batch_id → total grams put into source→batch edges"""
    facility_capacity_grams: dict[str, int]
    """facility_id → grams on facility→sink edges"""
    dump_batches: set[str]
    """batch IDs that were given ONLY dump edges (no facility edges)"""


def build_flow_network(
    batches: list[WasteBatch],
    facilities: list[RecoveryFacility],
    transport_costs: list[TransportCost],
    planning_horizon_end: datetime,
) -> GraphBuildResult:
    """Construct the directed MCF network from input data.

    Parameters
    ----------
    batches:
        All waste batches in scope.
    facilities:
        All recovery facilities.
    transport_costs:
        Pre-computed (batch_id, facility_id) → cost_per_kg mapping.
        Only pairs present here are eligible for allocation.
    planning_horizon_end:
        Batches whose available_until is before this time are excluded
        from the network and must be reported as unallocated externally.

    Returns
    -------
    GraphBuildResult with the constructed DiGraph and metadata.
    """
    G = nx.DiGraph()

    # Index transport costs for O(1) lookup
    tc_index: dict[tuple[str, str], float] = {
        (tc.batch_id, tc.facility_id): tc.cost_per_kg for tc in transport_costs
    }

    batch_supply: dict[str, int] = {}
    facility_capacity: dict[str, int] = {}
    dump_batches: set[str] = set()

    # --- Source and sink nodes (demand convention: negative = supply) ---
    G.add_node(SOURCE_NODE, demand=0)
    G.add_node(SINK_NODE, demand=0)

    # Total supply accumulates as we add batch edges
    total_supply_grams = 0

    for batch in batches:
        # Exclude past-deadline batches from the network entirely
        if batch.available_until < planning_horizon_end:
            continue

        supply_grams = _kg_to_grams(batch.quantity_kg)
        batch_supply[batch.id] = supply_grams
        total_supply_grams += supply_grams

        b_node = _batch_node(batch.id)
        G.add_node(b_node, demand=0)

        # Source → batch edge
        G.add_edge(
            SOURCE_NODE,
            b_node,
            capacity=supply_grams,
            weight=0,
        )

        # Dump edge: batch → sink (high penalty, full batch capacity)
        G.add_edge(
            b_node,
            SINK_NODE,
            capacity=supply_grams,
            weight=DUMP_PENALTY,
        )

        # Track whether any real facility edge is added
        has_facility_edge = False

        for facility in facilities:
            if not _is_compatible(batch, facility):
                continue

            # Must have a transport cost entry — never invent one
            tc_key = (batch.id, facility.id)
            if tc_key not in tc_index:
                continue

            transport_cost_per_kg = tc_index[tc_key]
            total_cost_per_kg = transport_cost_per_kg + facility.processing_cost_per_kg
            edge_weight = _cost_to_int(total_cost_per_kg)

            f_node = _facility_node(facility.id)

            # Add facility node if not already present
            if not G.has_node(f_node):
                G.add_node(f_node, demand=0)

            # Batch → facility edge
            # Capacity is the smaller of the batch supply and the
            # facility's remaining (total) capacity.  The facility→sink
            # edge enforces the actual capacity ceiling.
            edge_cap = min(supply_grams, _kg_to_grams(facility.capacity_kg))
            G.add_edge(
                b_node,
                f_node,
                capacity=edge_cap,
                weight=edge_weight,
            )
            has_facility_edge = True

        if not has_facility_edge:
            dump_batches.add(batch.id)

    # --- Facility → sink edges ---
    for facility in facilities:
        f_node = _facility_node(facility.id)
        if not G.has_node(f_node):
            continue
        cap_grams = _kg_to_grams(facility.capacity_kg)
        facility_capacity[facility.id] = cap_grams
        G.add_edge(
            f_node,
            SINK_NODE,
            capacity=cap_grams,
            weight=0,
        )

    # --- Set source/sink demands so MCF is balanced ---
    # NetworkX min_cost_flow requires sum(demand) == 0.
    # Source supplies, sink consumes.
    if total_supply_grams > 0:
        G.nodes[SOURCE_NODE]["demand"] = -total_supply_grams
        G.nodes[SINK_NODE]["demand"] = total_supply_grams

    return GraphBuildResult(
        graph=G,
        batch_supply_grams=batch_supply,
        facility_capacity_grams=facility_capacity,
        dump_batches=dump_batches,
    )


# ---------------------------------------------------------------------------
# Unit conversion helpers (module-level so solver.py can import them)
# ---------------------------------------------------------------------------


def _kg_to_grams(kg: float) -> int:
    """Convert kg to integer grams, rounding to nearest gram."""
    return max(1, round(kg * GRAMS_PER_KG))


def _grams_to_kg(grams: int) -> float:
    """Convert integer grams back to kg (rounded to 6 decimal places)."""
    return round(grams / GRAMS_PER_KG, 6)


def _cost_to_int(cost_per_kg: float) -> int:
    """Scale cost/kg to integer units for the MCF solver."""
    return max(0, round(cost_per_kg * COST_SCALE))


def _int_cost_to_float(scaled: int, quantity_grams: int) -> float:
    """Convert scaled integer cost back to float cost units.

    scaled      = cost_per_kg * COST_SCALE  (per kg)
    quantity_kg = quantity_grams / GRAMS_PER_KG

    total_cost = (scaled / COST_SCALE) * (quantity_grams / GRAMS_PER_KG)
    """
    return round((scaled / COST_SCALE) * (quantity_grams / GRAMS_PER_KG), 6)
