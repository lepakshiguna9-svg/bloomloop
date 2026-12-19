import json
import pytest

from pathlib import Path
from copy import deepcopy
from datetime import datetime, timezone

from tests.reference_optimizer import reference_optimize
from optimization.solver import solve
from optimization.models import (
    WasteBatch,
    RecoveryFacility,
    TransportCost
)

DATA = Path(__file__).resolve().parents[1] / "data"

with open(DATA / "flower_batches.json", encoding="utf-8") as file:
    BATCHES = json.load(file)

with open(DATA / "processors.json", encoding="utf-8") as file:
    PROCESSORS = json.load(file)


CONDITION_MAP = {
    "Fresh": "fresh",
    "Wilted": "wilting",
    "Degraded": "damaged",
    "Dried": "dried"
}

START = datetime(2026, 12, 19, tzinfo=timezone.utc)
END = datetime(2026, 12, 31, tzinfo=timezone.utc)
HORIZON = datetime(2026, 12, 20, tzinfo=timezone.utc)


def run_optimizer(batches, processors):

    waste_batches = [
        WasteBatch(
            id=b["batch_id"],
            flower_types=[b["flower_type"].lower()],
            quantity_kg=b["weight_kg"],
            condition=CONDITION_MAP[b["condition"]],
            available_from=START,
            available_until=END,
            source_location=b["event_id"]
        )
        for b in batches
    ]

    facilities = [
        RecoveryFacility(
            id=p["processor_id"],
            name=p["name"],
            accepted_flower_types=[],
            accepted_conditions=[
                CONDITION_MAP[c]
                for c in p["accepted_conditions"]
            ],
            capacity_kg=p["capacity_kg"],
            processing_cost_per_kg=1.0,
            location=p["processor_id"],
            is_available=p["available"]
        )
        for p in processors
    ]

    transport_costs = [
        TransportCost(
            batch_id=b["batch_id"],
            facility_id=p["processor_id"],
            cost_per_kg=1.0
        )
        for b in batches
        for p in processors
        if b.get("segregated", True)
    ]

    return solve(
        batches=waste_batches,
        facilities=facilities,
        transport_costs=transport_costs,
        planning_horizon_end=HORIZON
    )


def allocated_quantity(result):

    return sum(
        a.quantity_kg
        for a in result.allocations
    )


def unallocated_quantity(result):

    return sum(
        b.quantity_kg
        for b in result.unallocated_batches
    )


def test_actual_optimizer():

    expected = reference_optimize(
        deepcopy(BATCHES),
        deepcopy(PROCESSORS)
    )

    actual = run_optimizer(
        deepcopy(BATCHES),
        deepcopy(PROCESSORS)
    )

    assert allocated_quantity(actual) == pytest.approx(
        expected["allocated_kg"]
    )

    assert unallocated_quantity(actual) == pytest.approx(
        expected["unallocated_kg"]
    )

    assert allocated_quantity(actual) == pytest.approx(550)
    assert unallocated_quantity(actual) == pytest.approx(50)


def test_actual_waste_conservation():

    result = run_optimizer(
        deepcopy(BATCHES),
        deepcopy(PROCESSORS)
    )

    total_waste = sum(
        b["weight_kg"] for b in BATCHES
    )

    assert (
        allocated_quantity(result)
        + unallocated_quantity(result)
    ) == pytest.approx(total_waste)


def test_actual_processor_capacity():

    result = run_optimizer(
        deepcopy(BATCHES),
        deepcopy(PROCESSORS)
    )

    for processor in PROCESSORS:

        allocated = sum(
            a.quantity_kg
            for a in result.allocations
            if a.facility_id == processor["processor_id"]
        )

        assert allocated <= processor["capacity_kg"] + 0.000001


def test_actual_compatibility():

    result = run_optimizer(
        deepcopy(BATCHES),
        deepcopy(PROCESSORS)
    )

    batches = {
        b["batch_id"]: b for b in BATCHES
    }

    processors = {
        p["processor_id"]: p for p in PROCESSORS
    }

    for allocation in result.allocations:

        batch = batches[allocation.batch_id]

        processor = processors[allocation.facility_id]

        assert processor["available"]

        assert batch.get("segregated", True)

        assert batch["condition"] in processor[
            "accepted_conditions"
        ]


def test_actual_batch_capacity():

    result = run_optimizer(
        deepcopy(BATCHES),
        deepcopy(PROCESSORS)
    )

    for batch in BATCHES:

        allocated = sum(
            a.quantity_kg
            for a in result.allocations
            if a.batch_id == batch["batch_id"]
        )

        assert allocated <= batch["weight_kg"] + 0.000001


def test_actual_processor_unavailable():

    processors = deepcopy(PROCESSORS)

    processors[1]["available"] = False

    result = run_optimizer(
        deepcopy(BATCHES),
        processors
    )

    assert allocated_quantity(result) == pytest.approx(300)

    assert unallocated_quantity(result) == pytest.approx(300)

    for allocation in result.allocations:

        assert allocation.facility_id != processors[1]["processor_id"]