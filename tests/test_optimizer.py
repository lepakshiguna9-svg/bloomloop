import json
import pytest

from pathlib import Path
from copy import deepcopy

from tests.reference_optimizer import reference_optimize
from optimization import solve

DATA = Path(__file__).resolve().parents[1] / "data"

with open(DATA / "flower_batches.json") as file:
    BATCHES = json.load(file)

with open(DATA / "processors.json") as file:
    PROCESSORS = json.load(file)


def test_actual_optimizer():

    expected = reference_optimize(
        deepcopy(BATCHES),
        deepcopy(PROCESSORS)
    )

    actual = solve(
        deepcopy(BATCHES),
        deepcopy(PROCESSORS)
    )

    assert actual["allocated_kg"] == pytest.approx(
        expected["allocated_kg"]
    )

    assert actual["unallocated_kg"] == pytest.approx(
        expected["unallocated_kg"]
    )


def test_actual_waste_conservation():

    result = solve(
        deepcopy(BATCHES),
        deepcopy(PROCESSORS)
    )

    assert (
        result["allocated_kg"]
        + result["unallocated_kg"]
    ) == pytest.approx(600)


def test_actual_processor_capacity():

    result = solve(
        deepcopy(BATCHES),
        deepcopy(PROCESSORS)
    )

    for processor in PROCESSORS:

        allocated = sum(
            a["allocated_kg"]
            for a in result["allocations"]
            if a["processor_id"] == processor["processor_id"]
        )

        assert allocated <= processor["capacity_kg"] + 0.000001


def test_actual_compatibility():

    result = solve(
        deepcopy(BATCHES),
        deepcopy(PROCESSORS)
    )

    batches = {b["batch_id"]: b for b in BATCHES}

    processors = {
        p["processor_id"]: p for p in PROCESSORS
    }

    for allocation in result["allocations"]:

        batch = batches[allocation["batch_id"]]

        processor = processors[
            allocation["processor_id"]
        ]

        assert processor["available"]

        assert batch["condition"] in processor[
            "accepted_conditions"
        ]


def test_actual_batch_capacity():

    result = solve(
        deepcopy(BATCHES),
        deepcopy(PROCESSORS)
    )

    for batch in BATCHES:

        allocated = sum(
            a["allocated_kg"]
            for a in result["allocations"]
            if a["batch_id"] == batch["batch_id"]
        )

        assert allocated <= batch["weight_kg"] + 0.000001


def test_actual_processor_unavailable():

    processors = deepcopy(PROCESSORS)

    processors[1]["available"] = False

    result = solve(
        deepcopy(BATCHES),
        processors
    )

    assert result["allocated_kg"] == pytest.approx(300)

    assert result["unallocated_kg"] == pytest.approx(300)