"""Step 2 of engine verification: solve every case with the real Python engine.

Run from a checkout of the feature/optimization-engine branch (so `optimization` imports):
    python path/to/frontend/scripts/engine_fixtures.py path/to/frontend/scripts/fixtures

Reads engine-inputs.json, adds the 16 facility on/off combinations of the backend's own
sample_data.py, and writes engine-expected.json with inputs and the engine's results.
"""
import itertools
import json
import sys
from datetime import datetime
from pathlib import Path

from optimization.models import RecoveryFacility, SimulationScenario, TransportCost, WasteBatch
from optimization.sample_data import BATCHES, FACILITIES, HORIZON, TRANSPORT_COSTS
from optimization.simulator import _apply_scenario
from optimization.solver import solve

out_dir = Path(sys.argv[1])
cases = json.loads((out_dir / "engine-inputs.json").read_text(encoding="utf-8"))

expected = {}
for name, c in cases.items():
    batches = [WasteBatch(**b) for b in c["batches"]]
    facilities = [RecoveryFacility(**f) for f in c["facilities"]]
    costs = [TransportCost(**t) for t in c["transport_costs"]]
    result = solve(batches, facilities, costs, datetime.fromisoformat(c["horizon"].replace("Z", "+00:00")))
    expected[name] = {"inputs": c, "result": result.model_dump(mode="json")}

ids = [f.id for f in FACILITIES]
for n in range(len(ids) + 1):
    for combo in itertools.combinations(ids, n):
        facilities = _apply_scenario(FACILITIES, SimulationScenario(disabled_facility_ids=list(combo)))
        result = solve(BATCHES, facilities, TRANSPORT_COSTS, HORIZON)
        inputs = {
            "batches": [b.model_dump(mode="json") for b in BATCHES],
            "facilities": [f.model_dump(mode="json") for f in facilities],
            "transport_costs": [t.model_dump(mode="json") for t in TRANSPORT_COSTS],
            "horizon": HORIZON.isoformat(),
        }
        expected["sample-off:" + ("|".join(combo) or "none")] = {
            "inputs": inputs,
            "result": result.model_dump(mode="json"),
        }

(out_dir / "engine-expected.json").write_text(json.dumps(expected, indent=1), encoding="utf-8")
print(f"wrote {len(expected)} cases")
