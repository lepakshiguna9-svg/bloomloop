import json
from pathlib import Path

DATA = Path(__file__).resolve().parents[1] / "data"


def load_data(filename):
    with open(DATA / filename, encoding="utf-8") as file:
        return json.load(file)


events = load_data("events.json")
batches = load_data("flower_batches.json")
processors = load_data("processors.json")


def test_events_exist():
    assert len(events) > 0


def test_batches_exist():
    assert len(batches) > 0


def test_processors_exist():
    assert len(processors) > 0


def test_unique_event_ids():
    ids = [e["event_id"] for e in events]
    assert len(ids) == len(set(ids))


def test_unique_batch_ids():
    ids = [b["batch_id"] for b in batches]
    assert len(ids) == len(set(ids))


def test_unique_processor_ids():
    ids = [p["processor_id"] for p in processors]
    assert len(ids) == len(set(ids))


def test_positive_weights():
    for batch in batches:
        assert batch["weight_kg"] > 0


def test_valid_capacity():
    for processor in processors:
        assert processor["capacity_kg"] >= 0


def test_valid_flower_conditions():
    valid = ["Fresh", "Wilted", "Degraded"]

    for batch in batches:
        assert batch["condition"] in valid


def test_event_references():
    event_ids = {e["event_id"] for e in events}

    for batch in batches:
        assert batch["event_id"] in event_ids


def test_event_waste_consistency():
    for event in events:
        total = sum(
            b["weight_kg"]
            for b in batches
            if b["event_id"] == event["event_id"]
        )

        assert total == event["actual_waste_kg"]


def test_valid_guest_count():
    for event in events:
        assert event["guest_count"] > 0