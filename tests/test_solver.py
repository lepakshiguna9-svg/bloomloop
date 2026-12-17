"""
Tests for optimization/solver.py — core allocation logic.

Each test names which requirement it exercises in its docstring.
"""

from __future__ import annotations

from datetime import timedelta

import pytest

from optimization.models import TransportCost, UnallocatedBatch
from optimization.solver import solve
from tests.conftest import (
    HORIZON,
    NOW,
    PAST,
    make_batch,
    make_facility,
    make_tc,
)


# ---------------------------------------------------------------------------
# 1. Basic allocation — all waste placed
# ---------------------------------------------------------------------------


class TestBasicAllocation:
    def test_single_batch_single_facility(self):
        """One batch, one compatible facility → fully allocated, status optimal."""
        b = make_batch("b1", quantity_kg=10.0)
        f = make_facility("f1", capacity_kg=100.0, processing_cost_per_kg=1.0)
        tc = make_tc("b1", "f1", cost_per_kg=2.0)

        result = solve([b], [f], [tc], HORIZON)

        assert result.solver_status == "optimal"
        assert len(result.allocations) == 1
        assert result.allocations[0].batch_id == "b1"
        assert result.allocations[0].facility_id == "f1"
        assert abs(result.allocations[0].quantity_kg - 10.0) < 0.01

    def test_two_batches_two_facilities_all_allocated(self):
        """Two batches each compatible with their own facility → all allocated."""
        b1 = make_batch("b1", flower_types=["rose"], quantity_kg=5.0)
        b2 = make_batch("b2", flower_types=["lily"], quantity_kg=8.0)
        f1 = make_facility("f1", accepted_flower_types=["rose"], capacity_kg=50.0)
        f2 = make_facility("f2", accepted_flower_types=["lily"], capacity_kg=50.0)
        tcs = [make_tc("b1", "f1"), make_tc("b2", "f2")]

        result = solve([b1, b2], [f1, f2], tcs, HORIZON)

        assert result.solver_status == "optimal"
        assert len(result.unallocated_batches) == 0
        total_qty = sum(a.quantity_kg for a in result.allocations)
        assert abs(total_qty - 13.0) < 0.02

    def test_total_cost_is_sum_of_edges(self):
        """total_cost == sum of all transport + processing costs across edges."""
        b = make_batch("b1", quantity_kg=10.0)
        f = make_facility("f1", capacity_kg=100.0, processing_cost_per_kg=1.0)
        tc = make_tc("b1", "f1", cost_per_kg=2.0)

        result = solve([b], [f], [tc], HORIZON)

        expected_cost = 10.0 * (2.0 + 1.0)  # 30.0
        assert abs(result.total_cost - expected_cost) < 0.01


# ---------------------------------------------------------------------------
# 2. Capacity constraints — partial allocation
# ---------------------------------------------------------------------------


class TestCapacityConstraints:
    def test_facility_capacity_limits_allocation(self):
        """Facility with capacity < batch quantity → partial allocation, rest unallocated."""
        b = make_batch("b1", quantity_kg=20.0)
        f = make_facility("f1", capacity_kg=10.0)
        tc = make_tc("b1", "f1")

        result = solve([b], [f], [tc], HORIZON)

        assert result.solver_status == "partial"
        assert len(result.allocations) == 1
        assert abs(result.allocations[0].quantity_kg - 10.0) < 0.01
        assert len(result.unallocated_batches) == 1
        assert abs(result.unallocated_batches[0].quantity_kg - 10.0) < 0.01
        assert result.unallocated_batches[0].reason == "capacity_exceeded"

    def test_multiple_facilities_absorb_large_batch(self):
        """A batch larger than any single facility can still be split across two."""
        b = make_batch("b1", quantity_kg=15.0)
        f1 = make_facility("f1", capacity_kg=10.0, processing_cost_per_kg=1.0)
        f2 = make_facility("f2", capacity_kg=10.0, processing_cost_per_kg=1.0)
        tcs = [make_tc("b1", "f1"), make_tc("b1", "f2")]

        result = solve([b], [f1, f2], tcs, HORIZON)

        total_allocated = sum(a.quantity_kg for a in result.allocations)
        assert abs(total_allocated - 15.0) < 0.02
        assert result.solver_status == "optimal"

    def test_all_facilities_full(self):
        """All facilities at capacity → all waste unallocated."""
        b = make_batch("b1", quantity_kg=20.0)
        f = make_facility("f1", capacity_kg=0.001)   # effectively full
        tc = make_tc("b1", "f1")

        result = solve([b], [f], [tc], HORIZON)

        # All or nearly all waste is unallocated
        total_unallocated = sum(u.quantity_kg for u in result.unallocated_batches)
        assert total_unallocated > 19.9


# ---------------------------------------------------------------------------
# 3. Incompatible materials
# ---------------------------------------------------------------------------


class TestIncompatibleMaterials:
    def test_wrong_flower_type_no_allocation(self):
        """Facility only accepts 'lily'; batch is 'rose' → no allocation."""
        b = make_batch("b1", flower_types=["rose"])
        f = make_facility("f1", accepted_flower_types=["lily"])
        tc = make_tc("b1", "f1")

        result = solve([b], [f], [tc], HORIZON)

        assert result.solver_status == "partial"
        assert len(result.allocations) == 0
        assert len(result.unallocated_batches) == 1
        assert result.unallocated_batches[0].reason == "no_compatible_facility"

    def test_wrong_condition_no_allocation(self):
        """Facility accepts only 'fresh'; batch is 'damaged' → no allocation."""
        b = make_batch("b1", condition="damaged")
        f = make_facility("f1", accepted_conditions=["fresh"])
        tc = make_tc("b1", "f1")

        result = solve([b], [f], [tc], HORIZON)

        assert len(result.allocations) == 0
        assert result.unallocated_batches[0].reason == "no_compatible_facility"

    def test_facility_accepts_all_flower_types(self):
        """Empty accepted_flower_types means the facility accepts everything."""
        b = make_batch("b1", flower_types=["exotic_orchid"])
        f = make_facility("f1", accepted_flower_types=[])  # accepts all
        tc = make_tc("b1", "f1")

        result = solve([b], [f], [tc], HORIZON)

        assert result.solver_status == "optimal"
        assert len(result.allocations) == 1

    def test_partial_overlap_in_flower_types_is_compatible(self):
        """Batch has [rose, lily]; facility accepts [lily] → compatible."""
        b = make_batch("b1", flower_types=["rose", "lily"])
        f = make_facility("f1", accepted_flower_types=["lily"])
        tc = make_tc("b1", "f1")

        result = solve([b], [f], [tc], HORIZON)

        assert result.solver_status == "optimal"


# ---------------------------------------------------------------------------
# 4. Partial allocation across multiple facilities
# ---------------------------------------------------------------------------


class TestPartialAllocation:
    def test_batch_split_across_facilities(self):
        """A single batch is split across two facilities when both are compatible."""
        b = make_batch("b1", quantity_kg=20.0)
        f1 = make_facility("f1", capacity_kg=12.0, processing_cost_per_kg=1.0)
        f2 = make_facility("f2", capacity_kg=12.0, processing_cost_per_kg=1.0)
        tcs = [make_tc("b1", "f1", cost_per_kg=1.0), make_tc("b1", "f2", cost_per_kg=1.0)]

        result = solve([b], [f1, f2], tcs, HORIZON)

        total_placed = sum(a.quantity_kg for a in result.allocations)
        assert abs(total_placed - 20.0) < 0.02
        assert result.solver_status == "optimal"
        # Both facilities should have received some flow
        facility_ids = {a.facility_id for a in result.allocations}
        assert len(facility_ids) == 2


# ---------------------------------------------------------------------------
# 5. Unavailable facilities
# ---------------------------------------------------------------------------


class TestUnavailableFacilities:
    def test_unavailable_facility_not_used(self):
        """is_available=False → facility excluded from allocations."""
        b = make_batch("b1", quantity_kg=10.0)
        f = make_facility("f1", is_available=False)
        tc = make_tc("b1", "f1")

        result = solve([b], [f], [tc], HORIZON)

        assert len(result.allocations) == 0
        assert result.unallocated_batches[0].reason == "no_compatible_facility"

    def test_one_available_one_not_uses_available(self):
        """With one available and one unavailable facility, uses the available one."""
        b = make_batch("b1", quantity_kg=10.0)
        f_unavail = make_facility("f1", is_available=False)
        f_avail = make_facility("f2", is_available=True)
        tcs = [make_tc("b1", "f1"), make_tc("b1", "f2")]

        result = solve([b], [f_unavail, f_avail], tcs, HORIZON)

        assert result.solver_status == "optimal"
        assert all(a.facility_id == "f2" for a in result.allocations)


# ---------------------------------------------------------------------------
# 6. Deadline exclusion
# ---------------------------------------------------------------------------


class TestDeadlineExclusion:
    def test_past_deadline_batch_is_unallocated(self):
        """Batch whose available_until < planning_horizon_end → unallocated/past_deadline."""
        b = make_batch(
            "b1",
            available_from=PAST - timedelta(hours=5),
            available_until=PAST,  # already expired
        )
        f = make_facility("f1")
        tc = make_tc("b1", "f1")

        # horizon is after the batch's deadline
        result = solve([b], [f], [tc], NOW + timedelta(hours=1))

        assert len(result.allocations) == 0
        assert result.unallocated_batches[0].reason == "past_deadline"

    def test_active_batch_is_allocated(self):
        """Batch whose available_until > planning_horizon_end is included normally."""
        b = make_batch(
            "b1",
            available_from=NOW,
            available_until=NOW + timedelta(hours=48),
        )
        f = make_facility("f1")
        tc = make_tc("b1", "f1")

        result = solve([b], [f], [tc], HORIZON)

        assert result.solver_status == "optimal"
        assert len(result.allocations) == 1


# ---------------------------------------------------------------------------
# 7. Cost minimization — solver picks cheaper route
# ---------------------------------------------------------------------------


class TestCostMinimization:
    def test_solver_picks_cheaper_facility(self):
        """When two compatible facilities exist, solver routes to the cheaper one."""
        b = make_batch("b1", quantity_kg=10.0)
        f_cheap = make_facility("f_cheap", capacity_kg=50.0, processing_cost_per_kg=0.5)
        f_expensive = make_facility("f_expensive", capacity_kg=50.0, processing_cost_per_kg=5.0)
        tcs = [
            make_tc("b1", "f_cheap", cost_per_kg=1.0),     # total 1.5/kg
            make_tc("b1", "f_expensive", cost_per_kg=1.0), # total 6.0/kg
        ]

        result = solve([b], [f_cheap, f_expensive], tcs, HORIZON)

        assert result.solver_status == "optimal"
        # All flow should go to cheap facility
        assert all(a.facility_id == "f_cheap" for a in result.allocations)

    def test_zero_transport_cost_preferred(self):
        """A facility with zero transport cost wins over one with non-zero cost."""
        b = make_batch("b1", quantity_kg=5.0)
        f1 = make_facility("f1", capacity_kg=50.0, processing_cost_per_kg=1.0)
        f2 = make_facility("f2", capacity_kg=50.0, processing_cost_per_kg=1.0)
        tcs = [
            TransportCost(batch_id="b1", facility_id="f1", cost_per_kg=0.0),
            TransportCost(batch_id="b1", facility_id="f2", cost_per_kg=5.0),
        ]

        result = solve([b], [f1, f2], tcs, HORIZON)

        assert all(a.facility_id == "f1" for a in result.allocations)


# ---------------------------------------------------------------------------
# 8. Empty inputs
# ---------------------------------------------------------------------------


class TestEmptyInputs:
    def test_no_batches_returns_empty(self):
        f = make_facility("f1")
        result = solve([], [f], [], HORIZON)
        assert result.solver_status == "empty"
        assert result.allocations == []

    def test_no_facilities_returns_unallocated(self):
        b = make_batch("b1")
        result = solve([b], [], [], HORIZON)
        assert result.solver_status == "empty"
        assert len(result.unallocated_batches) == 1

    def test_no_transport_costs_means_unallocated(self):
        """Without transport costs for a batch, it cannot be routed and is unallocated."""
        b = make_batch("b1")
        f = make_facility("f1")
        # Deliberately supply no transport costs
        result = solve([b], [f], [], HORIZON)

        # batch cannot be allocated — either empty status or unallocated
        total_allocated = sum(a.quantity_kg for a in result.allocations)
        total_unallocated = sum(u.quantity_kg for u in result.unallocated_batches)
        assert total_allocated == 0.0 or total_unallocated > 0

    def test_deterministic_on_identical_inputs(self):
        """Identical inputs produce identical outputs (no randomness)."""
        b = make_batch("b1", quantity_kg=10.0)
        f = make_facility("f1", capacity_kg=100.0)
        tc = make_tc("b1", "f1")

        r1 = solve([b], [f], [tc], HORIZON)
        r2 = solve([b], [f], [tc], HORIZON)

        assert r1.total_cost == r2.total_cost
        assert r1.solver_status == r2.solver_status
        assert len(r1.allocations) == len(r2.allocations)
