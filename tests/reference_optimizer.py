import json
import networkx as nx

from pathlib import Path

DATA = Path(__file__).resolve().parents[1] / "data"


def reference_optimize(batches, processors):

    graph = nx.DiGraph()

    graph.add_node("source")
    graph.add_node("sink")

    batch_ids = [b["batch_id"] for b in batches]
    processor_ids = [p["processor_id"] for p in processors]

    if len(batch_ids) != len(set(batch_ids)):
        raise ValueError("Duplicate batch IDs")

    if len(processor_ids) != len(set(processor_ids)):
        raise ValueError("Duplicate processor IDs")

    total = 0

    for batch in batches:

        weight = batch["weight_kg"]

        if weight < 0:
            raise ValueError("Negative waste quantity")

        batch_node = "batch:" + batch["batch_id"]

        graph.add_edge(
            "source",
            batch_node,
            capacity=weight
        )

        total += weight

    for processor in processors:

        capacity = processor["capacity_kg"]

        if capacity < 0:
            raise ValueError("Negative processor capacity")

        if not processor["available"]:
            continue

        processor_node = "processor:" + processor["processor_id"]

        graph.add_edge(
            processor_node,
            "sink",
            capacity=capacity
        )

        for batch in batches:

            if not batch.get("segregated", True):
                continue

            if batch["condition"] in processor["accepted_conditions"]:

                graph.add_edge(
                    "batch:" + batch["batch_id"],
                    processor_node,
                    capacity=batch["weight_kg"]
                )

    allocated, flow = nx.maximum_flow(
        graph,
        "source",
        "sink"
    )

    allocations = []

    for batch in batches:

        node = "batch:" + batch["batch_id"]

        for destination, weight in flow[node].items():

            if destination.startswith("processor:") and weight > 0:

                allocations.append({
                    "batch_id": batch["batch_id"],
                    "processor_id": destination.split(":", 1)[1],
                    "allocated_kg": weight
                })

    return {
        "total_waste_kg": total,
        "allocated_kg": allocated,
        "unallocated_kg": total - allocated,
        "recovery_percentage": round(
            allocated / total * 100, 2
        ) if total else 0,
        "allocations": allocations
    }


if __name__ == "__main__":

    with open(DATA / "flower_batches.json") as file:
        batches = json.load(file)

    with open(DATA / "processors.json") as file:
        processors = json.load(file)

    result = reference_optimize(batches, processors)

    print(json.dumps(result, indent=4))