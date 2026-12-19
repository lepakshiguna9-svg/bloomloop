// GENERATED from the backend's real solver (optimization.simulator.simulate) run on
// optimization/sample_data.py, once for every on/off combination of the 4 facilities.
// Key = disabled facility ids, sorted and joined with "|" (empty string = nothing disabled).
// Replace with a call to the backend simulation endpoint once it exists.

import type { SimulationResult } from "./types";

export const simulationScenarios: Record<string, SimulationResult> = {
  "": {
    "baseline": {
      "allocations": [
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 45.0,
          "transport_cost": 22.5,
          "processing_cost": 36.0
        },
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 5.0,
          "transport_cost": 4.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 20.0,
          "transport_cost": 14.0,
          "processing_cost": 24.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 10.0,
          "transport_cost": 9.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-mixed-dried-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 20.0,
          "transport_cost": 15.0,
          "processing_cost": 12.0
        },
        {
          "batch_id": "batch-damaged-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 15.0,
          "transport_cost": 6.0,
          "processing_cost": 12.0
        }
      ],
      "unallocated_batches": [],
      "total_cost": 166.5,
      "solver_status": "optimal"
    },
    "scenario": {
      "allocations": [
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 45.0,
          "transport_cost": 22.5,
          "processing_cost": 36.0
        },
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 5.0,
          "transport_cost": 4.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 20.0,
          "transport_cost": 14.0,
          "processing_cost": 24.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 10.0,
          "transport_cost": 9.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-mixed-dried-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 20.0,
          "transport_cost": 15.0,
          "processing_cost": 12.0
        },
        {
          "batch_id": "batch-damaged-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 15.0,
          "transport_cost": 6.0,
          "processing_cost": 12.0
        }
      ],
      "unallocated_batches": [],
      "total_cost": 166.5,
      "solver_status": "optimal"
    },
    "cost_delta": 0.0,
    "newly_unallocated": []
  },
  "facility-compost-01": {
    "baseline": {
      "allocations": [
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 45.0,
          "transport_cost": 22.5,
          "processing_cost": 36.0
        },
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 5.0,
          "transport_cost": 4.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 20.0,
          "transport_cost": 14.0,
          "processing_cost": 24.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 10.0,
          "transport_cost": 9.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-mixed-dried-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 20.0,
          "transport_cost": 15.0,
          "processing_cost": 12.0
        },
        {
          "batch_id": "batch-damaged-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 15.0,
          "transport_cost": 6.0,
          "processing_cost": 12.0
        }
      ],
      "unallocated_batches": [],
      "total_cost": 166.5,
      "solver_status": "optimal"
    },
    "scenario": {
      "allocations": [
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 40.0,
          "transport_cost": 32.0,
          "processing_cost": 48.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 30.0,
          "transport_cost": 27.0,
          "processing_cost": 18.0
        },
        {
          "batch_id": "batch-mixed-dried-01",
          "facility_id": "facility-potpourri-01",
          "quantity_kg": 20.0,
          "transport_cost": 20.0,
          "processing_cost": 50.0
        }
      ],
      "unallocated_batches": [
        {
          "batch_id": "batch-rose-fresh-01",
          "quantity_kg": 10.0,
          "reason": "capacity_exceeded"
        },
        {
          "batch_id": "batch-damaged-01",
          "quantity_kg": 15.0,
          "reason": "capacity_exceeded"
        }
      ],
      "total_cost": 195.0,
      "solver_status": "partial"
    },
    "cost_delta": 28.5,
    "newly_unallocated": [
      {
        "batch_id": "batch-damaged-01",
        "quantity_kg": 15.0,
        "reason": "capacity_exceeded"
      },
      {
        "batch_id": "batch-rose-fresh-01",
        "quantity_kg": 10.0,
        "reason": "capacity_exceeded"
      }
    ]
  },
  "facility-biogas-01": {
    "baseline": {
      "allocations": [
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 45.0,
          "transport_cost": 22.5,
          "processing_cost": 36.0
        },
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 5.0,
          "transport_cost": 4.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 20.0,
          "transport_cost": 14.0,
          "processing_cost": 24.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 10.0,
          "transport_cost": 9.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-mixed-dried-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 20.0,
          "transport_cost": 15.0,
          "processing_cost": 12.0
        },
        {
          "batch_id": "batch-damaged-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 15.0,
          "transport_cost": 6.0,
          "processing_cost": 12.0
        }
      ],
      "unallocated_batches": [],
      "total_cost": 166.5,
      "solver_status": "optimal"
    },
    "scenario": {
      "allocations": [
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 45.0,
          "transport_cost": 22.5,
          "processing_cost": 36.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 30.0,
          "transport_cost": 27.0,
          "processing_cost": 18.0
        },
        {
          "batch_id": "batch-mixed-dried-01",
          "facility_id": "facility-potpourri-01",
          "quantity_kg": 20.0,
          "transport_cost": 20.0,
          "processing_cost": 50.0
        },
        {
          "batch_id": "batch-damaged-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 15.0,
          "transport_cost": 6.0,
          "processing_cost": 12.0
        }
      ],
      "unallocated_batches": [
        {
          "batch_id": "batch-rose-fresh-01",
          "quantity_kg": 5.0,
          "reason": "capacity_exceeded"
        }
      ],
      "total_cost": 191.5,
      "solver_status": "partial"
    },
    "cost_delta": 25.0,
    "newly_unallocated": [
      {
        "batch_id": "batch-rose-fresh-01",
        "quantity_kg": 5.0,
        "reason": "capacity_exceeded"
      }
    ]
  },
  "facility-potpourri-01": {
    "baseline": {
      "allocations": [
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 45.0,
          "transport_cost": 22.5,
          "processing_cost": 36.0
        },
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 5.0,
          "transport_cost": 4.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 20.0,
          "transport_cost": 14.0,
          "processing_cost": 24.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 10.0,
          "transport_cost": 9.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-mixed-dried-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 20.0,
          "transport_cost": 15.0,
          "processing_cost": 12.0
        },
        {
          "batch_id": "batch-damaged-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 15.0,
          "transport_cost": 6.0,
          "processing_cost": 12.0
        }
      ],
      "unallocated_batches": [],
      "total_cost": 166.5,
      "solver_status": "optimal"
    },
    "scenario": {
      "allocations": [
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 45.0,
          "transport_cost": 22.5,
          "processing_cost": 36.0
        },
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 5.0,
          "transport_cost": 4.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 20.0,
          "transport_cost": 14.0,
          "processing_cost": 24.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 10.0,
          "transport_cost": 9.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-mixed-dried-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 20.0,
          "transport_cost": 15.0,
          "processing_cost": 12.0
        },
        {
          "batch_id": "batch-damaged-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 15.0,
          "transport_cost": 6.0,
          "processing_cost": 12.0
        }
      ],
      "unallocated_batches": [],
      "total_cost": 166.5,
      "solver_status": "optimal"
    },
    "cost_delta": 0.0,
    "newly_unallocated": []
  },
  "facility-vermicompost-01": {
    "baseline": {
      "allocations": [
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 45.0,
          "transport_cost": 22.5,
          "processing_cost": 36.0
        },
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 5.0,
          "transport_cost": 4.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 20.0,
          "transport_cost": 14.0,
          "processing_cost": 24.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 10.0,
          "transport_cost": 9.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-mixed-dried-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 20.0,
          "transport_cost": 15.0,
          "processing_cost": 12.0
        },
        {
          "batch_id": "batch-damaged-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 15.0,
          "transport_cost": 6.0,
          "processing_cost": 12.0
        }
      ],
      "unallocated_batches": [],
      "total_cost": 166.5,
      "solver_status": "optimal"
    },
    "scenario": {
      "allocations": [
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 40.0,
          "transport_cost": 20.0,
          "processing_cost": 32.0
        },
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 10.0,
          "transport_cost": 8.0,
          "processing_cost": 12.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 30.0,
          "transport_cost": 21.0,
          "processing_cost": 36.0
        },
        {
          "batch_id": "batch-mixed-dried-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 5.0,
          "transport_cost": 2.75,
          "processing_cost": 4.0
        },
        {
          "batch_id": "batch-mixed-dried-01",
          "facility_id": "facility-potpourri-01",
          "quantity_kg": 15.0,
          "transport_cost": 15.0,
          "processing_cost": 37.5
        },
        {
          "batch_id": "batch-damaged-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 15.0,
          "transport_cost": 6.0,
          "processing_cost": 12.0
        }
      ],
      "unallocated_batches": [],
      "total_cost": 206.25,
      "solver_status": "optimal"
    },
    "cost_delta": 39.75,
    "newly_unallocated": []
  },
  "facility-biogas-01|facility-compost-01": {
    "baseline": {
      "allocations": [
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 45.0,
          "transport_cost": 22.5,
          "processing_cost": 36.0
        },
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 5.0,
          "transport_cost": 4.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 20.0,
          "transport_cost": 14.0,
          "processing_cost": 24.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 10.0,
          "transport_cost": 9.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-mixed-dried-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 20.0,
          "transport_cost": 15.0,
          "processing_cost": 12.0
        },
        {
          "batch_id": "batch-damaged-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 15.0,
          "transport_cost": 6.0,
          "processing_cost": 12.0
        }
      ],
      "unallocated_batches": [],
      "total_cost": 166.5,
      "solver_status": "optimal"
    },
    "scenario": {
      "allocations": [
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 30.0,
          "transport_cost": 27.0,
          "processing_cost": 18.0
        },
        {
          "batch_id": "batch-mixed-dried-01",
          "facility_id": "facility-potpourri-01",
          "quantity_kg": 20.0,
          "transport_cost": 20.0,
          "processing_cost": 50.0
        }
      ],
      "unallocated_batches": [
        {
          "batch_id": "batch-rose-fresh-01",
          "quantity_kg": 50.0,
          "reason": "no_compatible_facility"
        },
        {
          "batch_id": "batch-damaged-01",
          "quantity_kg": 15.0,
          "reason": "capacity_exceeded"
        }
      ],
      "total_cost": 115.0,
      "solver_status": "partial"
    },
    "cost_delta": -51.5,
    "newly_unallocated": [
      {
        "batch_id": "batch-damaged-01",
        "quantity_kg": 15.0,
        "reason": "capacity_exceeded"
      },
      {
        "batch_id": "batch-rose-fresh-01",
        "quantity_kg": 50.0,
        "reason": "capacity_exceeded"
      }
    ]
  },
  "facility-compost-01|facility-potpourri-01": {
    "baseline": {
      "allocations": [
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 45.0,
          "transport_cost": 22.5,
          "processing_cost": 36.0
        },
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 5.0,
          "transport_cost": 4.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 20.0,
          "transport_cost": 14.0,
          "processing_cost": 24.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 10.0,
          "transport_cost": 9.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-mixed-dried-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 20.0,
          "transport_cost": 15.0,
          "processing_cost": 12.0
        },
        {
          "batch_id": "batch-damaged-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 15.0,
          "transport_cost": 6.0,
          "processing_cost": 12.0
        }
      ],
      "unallocated_batches": [],
      "total_cost": 166.5,
      "solver_status": "optimal"
    },
    "scenario": {
      "allocations": [
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 20.0,
          "transport_cost": 16.0,
          "processing_cost": 24.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 20.0,
          "transport_cost": 14.0,
          "processing_cost": 24.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 10.0,
          "transport_cost": 9.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-mixed-dried-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 20.0,
          "transport_cost": 15.0,
          "processing_cost": 12.0
        }
      ],
      "unallocated_batches": [
        {
          "batch_id": "batch-rose-fresh-01",
          "quantity_kg": 30.0,
          "reason": "capacity_exceeded"
        },
        {
          "batch_id": "batch-damaged-01",
          "quantity_kg": 15.0,
          "reason": "capacity_exceeded"
        }
      ],
      "total_cost": 120.0,
      "solver_status": "partial"
    },
    "cost_delta": -46.5,
    "newly_unallocated": [
      {
        "batch_id": "batch-damaged-01",
        "quantity_kg": 15.0,
        "reason": "capacity_exceeded"
      },
      {
        "batch_id": "batch-rose-fresh-01",
        "quantity_kg": 30.0,
        "reason": "capacity_exceeded"
      }
    ]
  },
  "facility-compost-01|facility-vermicompost-01": {
    "baseline": {
      "allocations": [
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 45.0,
          "transport_cost": 22.5,
          "processing_cost": 36.0
        },
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 5.0,
          "transport_cost": 4.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 20.0,
          "transport_cost": 14.0,
          "processing_cost": 24.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 10.0,
          "transport_cost": 9.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-mixed-dried-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 20.0,
          "transport_cost": 15.0,
          "processing_cost": 12.0
        },
        {
          "batch_id": "batch-damaged-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 15.0,
          "transport_cost": 6.0,
          "processing_cost": 12.0
        }
      ],
      "unallocated_batches": [],
      "total_cost": 166.5,
      "solver_status": "optimal"
    },
    "scenario": {
      "allocations": [
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 10.0,
          "transport_cost": 8.0,
          "processing_cost": 12.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 30.0,
          "transport_cost": 21.0,
          "processing_cost": 36.0
        },
        {
          "batch_id": "batch-mixed-dried-01",
          "facility_id": "facility-potpourri-01",
          "quantity_kg": 20.0,
          "transport_cost": 20.0,
          "processing_cost": 50.0
        }
      ],
      "unallocated_batches": [
        {
          "batch_id": "batch-rose-fresh-01",
          "quantity_kg": 40.0,
          "reason": "capacity_exceeded"
        },
        {
          "batch_id": "batch-damaged-01",
          "quantity_kg": 15.0,
          "reason": "no_compatible_facility"
        }
      ],
      "total_cost": 147.0,
      "solver_status": "partial"
    },
    "cost_delta": -19.5,
    "newly_unallocated": [
      {
        "batch_id": "batch-damaged-01",
        "quantity_kg": 15.0,
        "reason": "capacity_exceeded"
      },
      {
        "batch_id": "batch-rose-fresh-01",
        "quantity_kg": 40.0,
        "reason": "capacity_exceeded"
      }
    ]
  },
  "facility-biogas-01|facility-potpourri-01": {
    "baseline": {
      "allocations": [
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 45.0,
          "transport_cost": 22.5,
          "processing_cost": 36.0
        },
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 5.0,
          "transport_cost": 4.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 20.0,
          "transport_cost": 14.0,
          "processing_cost": 24.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 10.0,
          "transport_cost": 9.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-mixed-dried-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 20.0,
          "transport_cost": 15.0,
          "processing_cost": 12.0
        },
        {
          "batch_id": "batch-damaged-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 15.0,
          "transport_cost": 6.0,
          "processing_cost": 12.0
        }
      ],
      "unallocated_batches": [],
      "total_cost": 166.5,
      "solver_status": "optimal"
    },
    "scenario": {
      "allocations": [
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 45.0,
          "transport_cost": 22.5,
          "processing_cost": 36.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 10.0,
          "transport_cost": 9.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-mixed-dried-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 20.0,
          "transport_cost": 15.0,
          "processing_cost": 12.0
        },
        {
          "batch_id": "batch-damaged-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 15.0,
          "transport_cost": 6.0,
          "processing_cost": 12.0
        }
      ],
      "unallocated_batches": [
        {
          "batch_id": "batch-rose-fresh-01",
          "quantity_kg": 5.0,
          "reason": "capacity_exceeded"
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "quantity_kg": 20.0,
          "reason": "capacity_exceeded"
        }
      ],
      "total_cost": 118.5,
      "solver_status": "partial"
    },
    "cost_delta": -48.0,
    "newly_unallocated": [
      {
        "batch_id": "batch-rose-fresh-01",
        "quantity_kg": 5.0,
        "reason": "capacity_exceeded"
      },
      {
        "batch_id": "batch-lily-wilting-01",
        "quantity_kg": 20.0,
        "reason": "capacity_exceeded"
      }
    ]
  },
  "facility-biogas-01|facility-vermicompost-01": {
    "baseline": {
      "allocations": [
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 45.0,
          "transport_cost": 22.5,
          "processing_cost": 36.0
        },
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 5.0,
          "transport_cost": 4.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 20.0,
          "transport_cost": 14.0,
          "processing_cost": 24.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 10.0,
          "transport_cost": 9.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-mixed-dried-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 20.0,
          "transport_cost": 15.0,
          "processing_cost": 12.0
        },
        {
          "batch_id": "batch-damaged-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 15.0,
          "transport_cost": 6.0,
          "processing_cost": 12.0
        }
      ],
      "unallocated_batches": [],
      "total_cost": 166.5,
      "solver_status": "optimal"
    },
    "scenario": {
      "allocations": [
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 45.0,
          "transport_cost": 22.5,
          "processing_cost": 36.0
        },
        {
          "batch_id": "batch-mixed-dried-01",
          "facility_id": "facility-potpourri-01",
          "quantity_kg": 20.0,
          "transport_cost": 20.0,
          "processing_cost": 50.0
        },
        {
          "batch_id": "batch-damaged-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 15.0,
          "transport_cost": 6.0,
          "processing_cost": 12.0
        }
      ],
      "unallocated_batches": [
        {
          "batch_id": "batch-rose-fresh-01",
          "quantity_kg": 5.0,
          "reason": "capacity_exceeded"
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "quantity_kg": 30.0,
          "reason": "capacity_exceeded"
        }
      ],
      "total_cost": 146.5,
      "solver_status": "partial"
    },
    "cost_delta": -20.0,
    "newly_unallocated": [
      {
        "batch_id": "batch-lily-wilting-01",
        "quantity_kg": 30.0,
        "reason": "capacity_exceeded"
      },
      {
        "batch_id": "batch-rose-fresh-01",
        "quantity_kg": 5.0,
        "reason": "capacity_exceeded"
      }
    ]
  },
  "facility-potpourri-01|facility-vermicompost-01": {
    "baseline": {
      "allocations": [
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 45.0,
          "transport_cost": 22.5,
          "processing_cost": 36.0
        },
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 5.0,
          "transport_cost": 4.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 20.0,
          "transport_cost": 14.0,
          "processing_cost": 24.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 10.0,
          "transport_cost": 9.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-mixed-dried-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 20.0,
          "transport_cost": 15.0,
          "processing_cost": 12.0
        },
        {
          "batch_id": "batch-damaged-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 15.0,
          "transport_cost": 6.0,
          "processing_cost": 12.0
        }
      ],
      "unallocated_batches": [],
      "total_cost": 166.5,
      "solver_status": "optimal"
    },
    "scenario": {
      "allocations": [
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 40.0,
          "transport_cost": 20.0,
          "processing_cost": 32.0
        },
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 10.0,
          "transport_cost": 8.0,
          "processing_cost": 12.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 30.0,
          "transport_cost": 21.0,
          "processing_cost": 36.0
        },
        {
          "batch_id": "batch-mixed-dried-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 5.0,
          "transport_cost": 2.75,
          "processing_cost": 4.0
        },
        {
          "batch_id": "batch-damaged-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 15.0,
          "transport_cost": 6.0,
          "processing_cost": 12.0
        }
      ],
      "unallocated_batches": [
        {
          "batch_id": "batch-mixed-dried-01",
          "quantity_kg": 15.0,
          "reason": "capacity_exceeded"
        }
      ],
      "total_cost": 153.75,
      "solver_status": "partial"
    },
    "cost_delta": -12.75,
    "newly_unallocated": [
      {
        "batch_id": "batch-mixed-dried-01",
        "quantity_kg": 15.0,
        "reason": "capacity_exceeded"
      }
    ]
  },
  "facility-biogas-01|facility-compost-01|facility-potpourri-01": {
    "baseline": {
      "allocations": [
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 45.0,
          "transport_cost": 22.5,
          "processing_cost": 36.0
        },
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 5.0,
          "transport_cost": 4.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 20.0,
          "transport_cost": 14.0,
          "processing_cost": 24.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 10.0,
          "transport_cost": 9.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-mixed-dried-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 20.0,
          "transport_cost": 15.0,
          "processing_cost": 12.0
        },
        {
          "batch_id": "batch-damaged-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 15.0,
          "transport_cost": 6.0,
          "processing_cost": 12.0
        }
      ],
      "unallocated_batches": [],
      "total_cost": 166.5,
      "solver_status": "optimal"
    },
    "scenario": {
      "allocations": [
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 10.0,
          "transport_cost": 9.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-mixed-dried-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 20.0,
          "transport_cost": 15.0,
          "processing_cost": 12.0
        }
      ],
      "unallocated_batches": [
        {
          "batch_id": "batch-rose-fresh-01",
          "quantity_kg": 50.0,
          "reason": "no_compatible_facility"
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "quantity_kg": 20.0,
          "reason": "capacity_exceeded"
        },
        {
          "batch_id": "batch-damaged-01",
          "quantity_kg": 15.0,
          "reason": "capacity_exceeded"
        }
      ],
      "total_cost": 42.0,
      "solver_status": "partial"
    },
    "cost_delta": -124.5,
    "newly_unallocated": [
      {
        "batch_id": "batch-damaged-01",
        "quantity_kg": 15.0,
        "reason": "capacity_exceeded"
      },
      {
        "batch_id": "batch-lily-wilting-01",
        "quantity_kg": 20.0,
        "reason": "capacity_exceeded"
      },
      {
        "batch_id": "batch-rose-fresh-01",
        "quantity_kg": 50.0,
        "reason": "capacity_exceeded"
      }
    ]
  },
  "facility-biogas-01|facility-compost-01|facility-vermicompost-01": {
    "baseline": {
      "allocations": [
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 45.0,
          "transport_cost": 22.5,
          "processing_cost": 36.0
        },
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 5.0,
          "transport_cost": 4.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 20.0,
          "transport_cost": 14.0,
          "processing_cost": 24.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 10.0,
          "transport_cost": 9.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-mixed-dried-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 20.0,
          "transport_cost": 15.0,
          "processing_cost": 12.0
        },
        {
          "batch_id": "batch-damaged-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 15.0,
          "transport_cost": 6.0,
          "processing_cost": 12.0
        }
      ],
      "unallocated_batches": [],
      "total_cost": 166.5,
      "solver_status": "optimal"
    },
    "scenario": {
      "allocations": [
        {
          "batch_id": "batch-mixed-dried-01",
          "facility_id": "facility-potpourri-01",
          "quantity_kg": 20.0,
          "transport_cost": 20.0,
          "processing_cost": 50.0
        }
      ],
      "unallocated_batches": [
        {
          "batch_id": "batch-rose-fresh-01",
          "quantity_kg": 50.0,
          "reason": "no_compatible_facility"
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "quantity_kg": 30.0,
          "reason": "no_compatible_facility"
        },
        {
          "batch_id": "batch-damaged-01",
          "quantity_kg": 15.0,
          "reason": "no_compatible_facility"
        }
      ],
      "total_cost": 70.0,
      "solver_status": "partial"
    },
    "cost_delta": -96.5,
    "newly_unallocated": [
      {
        "batch_id": "batch-damaged-01",
        "quantity_kg": 15.0,
        "reason": "capacity_exceeded"
      },
      {
        "batch_id": "batch-lily-wilting-01",
        "quantity_kg": 30.0,
        "reason": "capacity_exceeded"
      },
      {
        "batch_id": "batch-rose-fresh-01",
        "quantity_kg": 50.0,
        "reason": "capacity_exceeded"
      }
    ]
  },
  "facility-compost-01|facility-potpourri-01|facility-vermicompost-01": {
    "baseline": {
      "allocations": [
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 45.0,
          "transport_cost": 22.5,
          "processing_cost": 36.0
        },
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 5.0,
          "transport_cost": 4.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 20.0,
          "transport_cost": 14.0,
          "processing_cost": 24.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 10.0,
          "transport_cost": 9.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-mixed-dried-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 20.0,
          "transport_cost": 15.0,
          "processing_cost": 12.0
        },
        {
          "batch_id": "batch-damaged-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 15.0,
          "transport_cost": 6.0,
          "processing_cost": 12.0
        }
      ],
      "unallocated_batches": [],
      "total_cost": 166.5,
      "solver_status": "optimal"
    },
    "scenario": {
      "allocations": [
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 10.0,
          "transport_cost": 8.0,
          "processing_cost": 12.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 30.0,
          "transport_cost": 21.0,
          "processing_cost": 36.0
        }
      ],
      "unallocated_batches": [
        {
          "batch_id": "batch-rose-fresh-01",
          "quantity_kg": 40.0,
          "reason": "capacity_exceeded"
        },
        {
          "batch_id": "batch-mixed-dried-01",
          "quantity_kg": 20.0,
          "reason": "no_compatible_facility"
        },
        {
          "batch_id": "batch-damaged-01",
          "quantity_kg": 15.0,
          "reason": "no_compatible_facility"
        }
      ],
      "total_cost": 77.0,
      "solver_status": "partial"
    },
    "cost_delta": -89.5,
    "newly_unallocated": [
      {
        "batch_id": "batch-damaged-01",
        "quantity_kg": 15.0,
        "reason": "capacity_exceeded"
      },
      {
        "batch_id": "batch-mixed-dried-01",
        "quantity_kg": 20.0,
        "reason": "capacity_exceeded"
      },
      {
        "batch_id": "batch-rose-fresh-01",
        "quantity_kg": 40.0,
        "reason": "capacity_exceeded"
      }
    ]
  },
  "facility-biogas-01|facility-potpourri-01|facility-vermicompost-01": {
    "baseline": {
      "allocations": [
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 45.0,
          "transport_cost": 22.5,
          "processing_cost": 36.0
        },
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 5.0,
          "transport_cost": 4.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 20.0,
          "transport_cost": 14.0,
          "processing_cost": 24.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 10.0,
          "transport_cost": 9.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-mixed-dried-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 20.0,
          "transport_cost": 15.0,
          "processing_cost": 12.0
        },
        {
          "batch_id": "batch-damaged-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 15.0,
          "transport_cost": 6.0,
          "processing_cost": 12.0
        }
      ],
      "unallocated_batches": [],
      "total_cost": 166.5,
      "solver_status": "optimal"
    },
    "scenario": {
      "allocations": [
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 45.0,
          "transport_cost": 22.5,
          "processing_cost": 36.0
        },
        {
          "batch_id": "batch-damaged-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 15.0,
          "transport_cost": 6.0,
          "processing_cost": 12.0
        }
      ],
      "unallocated_batches": [
        {
          "batch_id": "batch-rose-fresh-01",
          "quantity_kg": 5.0,
          "reason": "capacity_exceeded"
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "quantity_kg": 30.0,
          "reason": "capacity_exceeded"
        },
        {
          "batch_id": "batch-mixed-dried-01",
          "quantity_kg": 20.0,
          "reason": "capacity_exceeded"
        }
      ],
      "total_cost": 76.5,
      "solver_status": "partial"
    },
    "cost_delta": -90.0,
    "newly_unallocated": [
      {
        "batch_id": "batch-lily-wilting-01",
        "quantity_kg": 30.0,
        "reason": "capacity_exceeded"
      },
      {
        "batch_id": "batch-mixed-dried-01",
        "quantity_kg": 20.0,
        "reason": "capacity_exceeded"
      },
      {
        "batch_id": "batch-rose-fresh-01",
        "quantity_kg": 5.0,
        "reason": "capacity_exceeded"
      }
    ]
  },
  "facility-biogas-01|facility-compost-01|facility-potpourri-01|facility-vermicompost-01": {
    "baseline": {
      "allocations": [
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 45.0,
          "transport_cost": 22.5,
          "processing_cost": 36.0
        },
        {
          "batch_id": "batch-rose-fresh-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 5.0,
          "transport_cost": 4.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-biogas-01",
          "quantity_kg": 20.0,
          "transport_cost": 14.0,
          "processing_cost": 24.0
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 10.0,
          "transport_cost": 9.0,
          "processing_cost": 6.0
        },
        {
          "batch_id": "batch-mixed-dried-01",
          "facility_id": "facility-vermicompost-01",
          "quantity_kg": 20.0,
          "transport_cost": 15.0,
          "processing_cost": 12.0
        },
        {
          "batch_id": "batch-damaged-01",
          "facility_id": "facility-compost-01",
          "quantity_kg": 15.0,
          "transport_cost": 6.0,
          "processing_cost": 12.0
        }
      ],
      "unallocated_batches": [],
      "total_cost": 166.5,
      "solver_status": "optimal"
    },
    "scenario": {
      "allocations": [],
      "unallocated_batches": [
        {
          "batch_id": "batch-rose-fresh-01",
          "quantity_kg": 50.0,
          "reason": "no_compatible_facility"
        },
        {
          "batch_id": "batch-lily-wilting-01",
          "quantity_kg": 30.0,
          "reason": "no_compatible_facility"
        },
        {
          "batch_id": "batch-mixed-dried-01",
          "quantity_kg": 20.0,
          "reason": "no_compatible_facility"
        },
        {
          "batch_id": "batch-damaged-01",
          "quantity_kg": 15.0,
          "reason": "no_compatible_facility"
        }
      ],
      "total_cost": 0.0,
      "solver_status": "partial"
    },
    "cost_delta": -166.5,
    "newly_unallocated": [
      {
        "batch_id": "batch-damaged-01",
        "quantity_kg": 15.0,
        "reason": "capacity_exceeded"
      },
      {
        "batch_id": "batch-lily-wilting-01",
        "quantity_kg": 30.0,
        "reason": "capacity_exceeded"
      },
      {
        "batch_id": "batch-mixed-dried-01",
        "quantity_kg": 20.0,
        "reason": "capacity_exceeded"
      },
      {
        "batch_id": "batch-rose-fresh-01",
        "quantity_kg": 50.0,
        "reason": "capacity_exceeded"
      }
    ]
  }
};
