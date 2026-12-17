# BloomLoop Optimization Engine — Developer Notes

## Setup

```bash
pip install -r requirements.txt
```

## Run the tests

```bash
cd /path/to/bloomloop
python3 -m pytest tests/ -v
```

Expected output: **55 passed**.

## Run the sample dataset locally

```bash
python3 -m optimization.sample_data
```

This allocates 4 floral waste batches (115 kg total) across 4 facilities in
Bangalore using real minimum-cost flow, then runs a simulation where the
FloraGas biodigester goes offline.

## Import the module in backend code

```python
from optimization.solver import solve
from optimization.simulator import simulate
from optimization.reporter import build_report, format_report_text
from optimization.models import (
    WasteBatch, RecoveryFacility, TransportCost, SimulationScenario
)
from datetime import datetime, timezone

result = solve(
    batches=batches,
    facilities=facilities,
    transport_costs=transport_costs,
    planning_horizon_end=datetime.now(tz=timezone.utc),  # exclude expired batches
)
```

The backend imports `solve()` and `simulate()` directly — no FastAPI or database
layer is included in this module.

---

## Algorithm complexity

**Method:** Successive Shortest Paths (SSP), which is what NetworkX's
`min_cost_flow` implements internally.

| Quantity | Symbol |
|---|---|
| Waste batches | B |
| Recovery facilities | F |
| Graph nodes | V = B + F + 2 (source, sink) |
| Graph edges | E ≤ B×F + 2B + F (batch→facility + dump + facility→sink) |

**Time complexity:** O(V · E · log V)  
For typical BloomLoop inputs (10–50 batches, 5–20 facilities), this is
sub-millisecond on a laptop. NetworkX's implementation is pure Python; for
very large inputs (hundreds of batches × hundreds of facilities) OR-Tools
or scipy.sparse linear programming would be faster, but that is not needed
for the hackathon scope.

**Space complexity:** O(V + E) for the graph structure.

---

## Design decisions

### Integer gram representation
Quantities are converted from kg (float) to grams (int) before entering
NetworkX. This prevents floating-point precision errors in capacity
comparisons inside the MCF algorithm. The conversion back to kg is done
after the solver returns flow values.

### Integer cost scaling
Costs are multiplied by `COST_SCALE = 100_000` and rounded to integers
before entering the graph. This preserves 5 decimal places of cost
precision. Example: 0.00123 cost/kg → 123 (integer).

### Dump (penalty) edges
Every batch node has a direct edge to the sink with weight `DUMP_PENALTY`
(10 billion). This guarantees the MCF problem is always feasible, so the
solver never raises `NetworkXUnfeasible`. Batches routed through dump edges
are reported as unallocated.

### Transport costs are never invented
The optimizer only allocates a (batch, facility) pair if a `TransportCost`
entry exists for it in the input. Missing pairs simply have no edge in the
graph. This is a deliberate design constraint: the backend team owns
transport cost computation.

### No mutation in simulation
`simulator.py` deep-copies the facility list before applying any scenario
patch. Original `RecoveryFacility` objects are never mutated.

### `planning_horizon_end` semantics
Pass `datetime.now(tz=timezone.utc)` to include all batches that are
currently alive. Batches with `available_until < planning_horizon_end` are
excluded as past-deadline. Use a future timestamp only when you want to
exclude batches that expire before that point.

---

## Module layout

```
optimization/
  __init__.py      — public re-exports
  models.py        — Pydantic data models (shared contracts)
  graph.py         — NetworkX flow network construction + unit conversions
  solver.py        — solve() — runs MCF, returns AllocationResult
  reporter.py      — build_report() — statistics and text formatting
  simulator.py     — simulate() — what-if scenario comparison
  sample_data.py   — realistic sample dataset + demo runner

tests/
  conftest.py      — shared fixtures and factory helpers
  test_models.py   — Pydantic validation rules
  test_solver.py   — core allocation logic (28 cases)
  test_simulator.py — scenario analysis (10 cases)
  test_reporter.py — statistics and formatting (7 cases)
```
