"""
Tests for optimization/simulator.py — what-if scenario analysis.
"""

from __future__ import annotations

from datetime import timedelta

import pytest

from optimization.models import SimulationScenario
from optimization.simulator import simulate
from tests.conftest import HORIZON, NOW, make_batch, make_facility, make_tc


# ---------------------------------------------------------------------------
# Facility shutdown scenario
# ---------------------------------------------------------------------------


class TestFacilityShutdown:
    def test_disabling_only_facility_increases_unallocated(self):
        """Disabling the sole facility should displace all allocated waste."""
        b = make_batch("b1", quantity_kg=10.0)
        f = make_facility("f1", capacity_kg=100.0)
        tc = make_tc("b1", "f1")

        scenario = SimulationScenario(disabled_facility_ids=["f1"])
        result = simulate([b], [f], [tc], scenario, HORIZON)

        # Baseline should have allocated the batch
        baseline_allocated = sum(a.quantity_kg for a in result.baseline.allocations)
        assert baseline_allocated > 0

        # Scenario should have no allocations (facility is off)
        scenario_allocated = sum(a.quantity_kg for a in result.scenario.allocations)
        assert scenario_allocated == 0.0

        # newly_unallocated captures the displaced quantity
        assert len(result.newly_unallocated) == 1
        assert abs(result.newly_unallocated[0].quantity_kg - 10.0) < 0.01

    def test_disabling_nonexistent_facility_has_no_effect(self):
        """Disabling an ID not in the facility list changes nothing."""
        b = make_batch("b1", quantity_kg=10.0)
        f = make_facility("f1")
        tc = make_tc("b1", "f1")

        scenario = SimulationScenario(disabled_facility_ids=["f_ghost"])
        result = simulate([b], [f], [tc], scenario, HORIZON)

        assert result.cost_delta == 0.0
        assert result.newly_unallocated == []

    def test_disabling_one_of_two_facilities_reroutes(self):
        """With two facilities, disabling one reroutes flow to the other."""
        b = make_batch("b1", quantity_kg=10.0)
        f1 = make_facility("f1", capacity_kg=20.0, processing_cost_per_kg=1.0)
        f2 = make_facility("f2", capacity_kg=20.0, processing_cost_per_kg=2.0)  # more expensive
        tcs = [make_tc("b1", "f1", cost_per_kg=1.0), make_tc("b1", "f2", cost_per_kg=1.0)]

        scenario = SimulationScenario(disabled_facility_ids=["f1"])
        result = simulate([b], [f1, f2], tcs, scenario, HORIZON)

        # Scenario cost should be higher (f2 has higher processing cost)
        assert result.cost_delta > 0

        # All batch still allocated in scenario (via f2)
        scenario_allocated = sum(a.quantity_kg for a in result.scenario.allocations)
        assert abs(scenario_allocated - 10.0) < 0.02


# ---------------------------------------------------------------------------
# Capacity change scenario
# ---------------------------------------------------------------------------


class TestCapacityChange:
    def test_reducing_capacity_displaces_waste(self):
        """Halving a facility's capacity should leave some waste unallocated."""
        b = make_batch("b1", quantity_kg=20.0)
        f = make_facility("f1", capacity_kg=20.0)   # exactly fits baseline
        tc = make_tc("b1", "f1")

        scenario = SimulationScenario(capacity_overrides={"f1": 10.0})  # halved
        result = simulate([b], [f], [tc], scenario, HORIZON)

        # Scenario should allocate only 10 kg
        scenario_allocated = sum(a.quantity_kg for a in result.scenario.allocations)
        assert abs(scenario_allocated - 10.0) < 0.01
        assert len(result.newly_unallocated) == 1

    def test_increasing_capacity_absorbs_more(self):
        """Doubling a capacity-limited facility absorbs waste that was previously unallocated."""
        b = make_batch("b1", quantity_kg=20.0)
        f = make_facility("f1", capacity_kg=10.0)   # too small for full batch
        tc = make_tc("b1", "f1")

        scenario = SimulationScenario(capacity_overrides={"f1": 25.0})  # doubled+
        result = simulate([b], [f], [tc], scenario, HORIZON)

        # Scenario should fully allocate all 20 kg
        scenario_allocated = sum(a.quantity_kg for a in result.scenario.allocations)
        assert abs(scenario_allocated - 20.0) < 0.02
        assert result.scenario.solver_status == "optimal"

        # Baseline should be partial (only 10 kg placed)
        baseline_allocated = sum(a.quantity_kg for a in result.baseline.allocations)
        assert abs(baseline_allocated - 10.0) < 0.02

        # Scenario places more waste so its absolute cost is higher,
        # but no batches are newly_unallocated (the opposite — fewer)
        assert result.newly_unallocated == []


# ---------------------------------------------------------------------------
# Original inputs are not mutated
# ---------------------------------------------------------------------------


class TestNoMutation:
    def test_original_facilities_unchanged_after_simulate(self):
        """simulate() must not mutate the original facility list."""
        b = make_batch("b1")
        f = make_facility("f1", capacity_kg=50.0, is_available=True)
        tc = make_tc("b1", "f1")

        original_capacity = f.capacity_kg
        original_available = f.is_available

        scenario = SimulationScenario(
            disabled_facility_ids=["f1"],
            capacity_overrides={"f1": 999.0},
        )
        simulate([b], [f], [tc], scenario, HORIZON)

        # Original facility must be unchanged
        assert f.capacity_kg == original_capacity
        assert f.is_available == original_available


# ---------------------------------------------------------------------------
# Cost delta correctness
# ---------------------------------------------------------------------------


class TestCostDelta:
    def test_empty_scenario_has_zero_cost_delta(self):
        """An empty (no-op) scenario produces zero cost delta."""
        b = make_batch("b1", quantity_kg=10.0)
        f = make_facility("f1")
        tc = make_tc("b1", "f1", cost_per_kg=2.0)

        scenario = SimulationScenario()  # nothing changed
        result = simulate([b], [f], [tc], scenario, HORIZON)

        assert result.cost_delta == 0.0

    def test_cost_delta_is_scenario_minus_baseline(self):
        """cost_delta == scenario.total_cost - baseline.total_cost."""
        b = make_batch("b1", quantity_kg=10.0)
        f1 = make_facility("f1", capacity_kg=50.0, processing_cost_per_kg=1.0)
        f2 = make_facility("f2", capacity_kg=50.0, processing_cost_per_kg=3.0)
        tcs = [make_tc("b1", "f1", cost_per_kg=1.0), make_tc("b1", "f2", cost_per_kg=1.0)]

        # Disabling f1 forces flow to f2 (more expensive)
        scenario = SimulationScenario(disabled_facility_ids=["f1"])
        result = simulate([b], [f1, f2], tcs, scenario, HORIZON)

        expected_delta = result.scenario.total_cost - result.baseline.total_cost
        assert abs(result.cost_delta - expected_delta) < 1e-9
