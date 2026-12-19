
import json
import pytest

from pathlib import Path
from copy import deepcopy
from tests.reference_optimizer import reference_optimize

DATA = Path(__file__).resolve().parents[1] / "data"

with open(DATA / "flower_batches.json") as file:
    BATCHES = json.load(file)

with open(DATA / "processors.json") as file:
    PROCESSORS = json.load(file)

with open(DATA / "scenarios.json") as file:
    SCENARIOS = json.load(file)


def test_normal_scenario():

    result = reference_optimize(BATCHES, PROCESSORS)

    assert result["allocated_kg"] == 550
    assert result["unallocated_kg"] == 50


def test_waste_conservation():

    result = reference_optimize(BATCHES, PROCESSORS)

    assert (
        result["allocated_kg"]
        + result["unallocated_kg"]
        == result["total_waste_kg"]
    )


def test_zero_waste():

    result = reference_optimize([], PROCESSORS)

    assert result["allocated_kg"] == 0


def test_no_processors():

    result = reference_optimize(BATCHES, [])

    assert result["allocated_kg"] == 0
    assert result["unallocated_kg"] == 600


def test_zero_capacity():

    processors = deepcopy(PROCESSORS)

    for p in processors:
        p["capacity_kg"] = 0

    result = reference_optimize(BATCHES, processors)

    assert result["allocated_kg"] == 0


def test_processor_unavailable():

    processors = deepcopy(PROCESSORS)

    processors[1]["available"] = False

    result = reference_optimize(BATCHES, processors)

    assert result["allocated_kg"] == 300
    assert result["unallocated_kg"] == 300


def test_negative_weight():

    batches = deepcopy(BATCHES)
    batches[0]["weight_kg"] = -50

    with pytest.raises(ValueError):
        reference_optimize(batches, PROCESSORS)


def test_processor_capacity():

    result = reference_optimize(BATCHES, PROCESSORS)

    for processor in PROCESSORS:

        allocated = sum(
            a["allocated_kg"]
            for a in result["allocations"]
            if a["processor_id"] == processor["processor_id"]
        )

        assert allocated <= processor["capacity_kg"]


def test_compatibility():

    result = reference_optimize(BATCHES, PROCESSORS)

    batches = {b["batch_id"]: b for b in BATCHES}

    processors = {
        p["processor_id"]: p for p in PROCESSORS
    }

    for allocation in result["allocations"]:

        batch = batches[allocation["batch_id"]]

        processor = processors[
            allocation["processor_id"]
        ]

        assert batch["condition"] in processor[
            "accepted_conditions"
        ]


def test_unsegregated_waste():

    batches = deepcopy(BATCHES)

    for batch in batches:
        batch["segregated"] = False

    result = reference_optimize(batches, PROCESSORS)

    assert result["allocated_kg"] == 0


@pytest.mark.parametrize("scenario", SCENARIOS)
def test_what_if_scenarios(scenario):

    processors = deepcopy(PROCESSORS)

    for processor in processors:

        if processor["processor_id"] in scenario[
            "unavailable_processors"
        ]:
            processor["available"] = False

    result = reference_optimize(BATCHES, processors)

    assert result["allocated_kg"] == scenario[
        "expected_allocated_kg"
    ]

    assert result["unallocated_kg"] == scenario[
        "expected_unallocated_kg"
    ]
