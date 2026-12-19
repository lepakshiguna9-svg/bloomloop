"""
Tests for optimization/models.py — Pydantic validation rules.
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

import pytest
from pydantic import ValidationError

from optimization.models import (
    RecoveryFacility,
    SimulationScenario,
    TransportCost,
    WasteBatch,
)
from tests.conftest import NOW, make_batch, make_facility


# ---------------------------------------------------------------------------
# WasteBatch validation
# ---------------------------------------------------------------------------


class TestWasteBatch:
    def test_valid_batch_is_accepted(self):
        b = make_batch("b1")
        assert b.id == "b1"
        assert b.quantity_kg == 10.0

    def test_negative_quantity_rejected(self):
        with pytest.raises(ValidationError, match="greater than"):
            make_batch("b1", quantity_kg=-5.0)

    def test_zero_quantity_rejected(self):
        with pytest.raises(ValidationError, match="greater than"):
            make_batch("b1", quantity_kg=0.0)

    def test_empty_flower_types_rejected(self):
        with pytest.raises(ValidationError):
            WasteBatch(
                id="b1",
                flower_types=[],          # min_length=1
                quantity_kg=10.0,
                condition="fresh",
                available_from=NOW,
                available_until=NOW + timedelta(hours=24),
                source_location="A",
            )

    def test_invalid_condition_rejected(self):
        with pytest.raises(ValidationError):
            make_batch("b1", condition="rotten")  # type: ignore[arg-type]

    def test_available_until_before_from_rejected(self):
        with pytest.raises(ValidationError, match="available_until"):
            WasteBatch(
                id="b1",
                flower_types=["rose"],
                quantity_kg=10.0,
                condition="fresh",
                available_from=NOW + timedelta(hours=24),
                available_until=NOW,          # before available_from
                source_location="A",
            )

    def test_all_valid_conditions_accepted(self):
        for cond in ("fresh", "wilting", "dried", "damaged"):
            b = make_batch("b1", condition=cond)
            assert b.condition == cond


# ---------------------------------------------------------------------------
# RecoveryFacility validation
# ---------------------------------------------------------------------------


class TestRecoveryFacility:
    def test_valid_facility_accepted(self):
        f = make_facility("f1")
        assert f.id == "f1"
        assert f.is_available is True

    def test_zero_capacity_rejected(self):
        with pytest.raises(ValidationError, match="greater than"):
            make_facility("f1", capacity_kg=0.0)

    def test_negative_capacity_rejected(self):
        with pytest.raises(ValidationError, match="greater than"):
            make_facility("f1", capacity_kg=-10.0)

    def test_negative_processing_cost_rejected(self):
        with pytest.raises(ValidationError, match="greater than or equal"):
            RecoveryFacility(
                id="f1",
                name="F1",
                capacity_kg=100.0,
                processing_cost_per_kg=-0.01,
                location="B",
            )

    def test_empty_accepted_flower_types_means_all(self):
        f = make_facility("f1", accepted_flower_types=[])
        assert f.accepted_flower_types == []

    def test_unavailable_facility(self):
        f = make_facility("f1", is_available=False)
        assert f.is_available is False


# ---------------------------------------------------------------------------
# TransportCost validation
# ---------------------------------------------------------------------------


class TestTransportCost:
    def test_valid_transport_cost(self):
        tc = TransportCost(batch_id="b1", facility_id="f1", cost_per_kg=2.5)
        assert tc.cost_per_kg == 2.5

    def test_zero_transport_cost_accepted(self):
        tc = TransportCost(batch_id="b1", facility_id="f1", cost_per_kg=0.0)
        assert tc.cost_per_kg == 0.0

    def test_negative_transport_cost_rejected(self):
        with pytest.raises(ValidationError, match="greater than or equal"):
            TransportCost(batch_id="b1", facility_id="f1", cost_per_kg=-1.0)


# ---------------------------------------------------------------------------
# SimulationScenario validation
# ---------------------------------------------------------------------------


class TestSimulationScenario:
    def test_empty_scenario_valid(self):
        s = SimulationScenario()
        assert s.disabled_facility_ids == []
        assert s.capacity_overrides == {}

    def test_zero_capacity_override_rejected(self):
        with pytest.raises(ValidationError, match="must be > 0"):
            SimulationScenario(capacity_overrides={"f1": 0.0})

    def test_negative_capacity_override_rejected(self):
        with pytest.raises(ValidationError, match="must be > 0"):
            SimulationScenario(capacity_overrides={"f1": -50.0})

    def test_valid_scenario(self):
        s = SimulationScenario(
            disabled_facility_ids=["f1"],
            capacity_overrides={"f2": 200.0},
        )
        assert "f1" in s.disabled_facility_ids
        assert s.capacity_overrides["f2"] == 200.0
