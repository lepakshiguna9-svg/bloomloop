// Sample data copied from the backend's optimization/sample_data.py, with the
// allocation/report/simulation values produced by running the real solver on it.
// Replace with API calls (see api.ts) once the backend exposes endpoints.

import type {
  AllocationReport,
  AllocationResult,
  RecoveryFacility,
  SimulationResult,
  SimulationScenarioInfo,
  WasteBatch,
} from "./types";

const NOW = Date.parse("2026-06-15T08:00:00Z");
const at = (hours: number) => new Date(NOW + hours * 3_600_000).toISOString();

export const PLAN_START = at(0);

export const batches: WasteBatch[] = [
  {
    id: "batch-rose-fresh-01",
    flower_types: ["rose"],
    quantity_kg: 50,
    condition: "fresh",
    available_from: at(0),
    available_until: at(12),
    source_location: "Bangalore Central Market",
  },
  {
    id: "batch-lily-wilting-01",
    flower_types: ["lily", "carnation"],
    quantity_kg: 30,
    condition: "wilting",
    available_from: at(0),
    available_until: at(18),
    source_location: "Mysore Flower Exchange",
  },
  {
    id: "batch-mixed-dried-01",
    flower_types: ["rose", "marigold", "jasmine"],
    quantity_kg: 20,
    condition: "dried",
    available_from: at(0),
    available_until: at(24),
    source_location: "Hosur Road Florist Hub",
  },
  {
    id: "batch-damaged-01",
    flower_types: ["rose"],
    quantity_kg: 15,
    condition: "damaged",
    available_from: at(0),
    available_until: at(6),
    source_location: "Koramangala Boutique",
  },
];

export const facilities: RecoveryFacility[] = [
  {
    id: "facility-compost-01",
    name: "GreenCycle Composting Unit",
    accepted_flower_types: [],
    accepted_conditions: ["fresh", "wilting", "dried", "damaged"],
    capacity_kg: 60,
    processing_cost_per_kg: 0.8,
    location: "Electronic City, Bangalore",
    is_available: true,
  },
  {
    id: "facility-biogas-01",
    name: "FloraGas Biodigester",
    accepted_flower_types: ["rose", "lily", "carnation"],
    accepted_conditions: ["fresh", "wilting"],
    capacity_kg: 40,
    processing_cost_per_kg: 1.2,
    location: "Peenya Industrial Area",
    is_available: true,
  },
  {
    id: "facility-potpourri-01",
    name: "Artisan Dried Blends Co.",
    accepted_flower_types: ["rose", "marigold", "jasmine", "lavender"],
    accepted_conditions: ["dried"],
    capacity_kg: 25,
    processing_cost_per_kg: 2.5,
    location: "Indiranagar Craft Zone",
    is_available: true,
  },
  {
    id: "facility-vermicompost-01",
    name: "EarthWorm Vermicompost Farm",
    accepted_flower_types: [],
    accepted_conditions: ["wilting", "dried", "damaged"],
    capacity_kg: 30,
    processing_cost_per_kg: 0.6,
    location: "Whitefield Agri-Park",
    is_available: true,
  },
];

export const baselineResult: AllocationResult = {
  allocations: [
    {
      batch_id: "batch-rose-fresh-01",
      facility_id: "facility-compost-01",
      quantity_kg: 45,
      transport_cost: 22.5,
      processing_cost: 36,
    },
    {
      batch_id: "batch-rose-fresh-01",
      facility_id: "facility-biogas-01",
      quantity_kg: 5,
      transport_cost: 4,
      processing_cost: 6,
    },
    {
      batch_id: "batch-lily-wilting-01",
      facility_id: "facility-biogas-01",
      quantity_kg: 20,
      transport_cost: 14,
      processing_cost: 24,
    },
    {
      batch_id: "batch-lily-wilting-01",
      facility_id: "facility-vermicompost-01",
      quantity_kg: 10,
      transport_cost: 9,
      processing_cost: 6,
    },
    {
      batch_id: "batch-mixed-dried-01",
      facility_id: "facility-vermicompost-01",
      quantity_kg: 20,
      transport_cost: 15,
      processing_cost: 12,
    },
    {
      batch_id: "batch-damaged-01",
      facility_id: "facility-compost-01",
      quantity_kg: 15,
      transport_cost: 6,
      processing_cost: 12,
    },
  ],
  unallocated_batches: [],
  total_cost: 166.5,
  solver_status: "optimal",
};

export const baselineReport: AllocationReport = {
  total_generated_kg: 115,
  total_allocated_kg: 115,
  total_unallocated_kg: 0,
  recovery_percentage: 100,
  total_transport_cost: 70.5,
  total_processing_cost: 96,
  total_cost: 166.5,
  solver_status: "optimal",
  facility_utilization: {
    "facility-compost-01": 60,
    "facility-biogas-01": 25,
    "facility-vermicompost-01": 30,
  },
};

export const simulationScenario: SimulationScenarioInfo = {
  label: "FloraGas Biodigester goes offline",
  disabled_facility_ids: ["facility-biogas-01"],
};

export const simulationResult: SimulationResult = {
  baseline: baselineResult,
  scenario: {
    allocations: [
      {
        batch_id: "batch-rose-fresh-01",
        facility_id: "facility-compost-01",
        quantity_kg: 45,
        transport_cost: 22.5,
        processing_cost: 36,
      },
      {
        batch_id: "batch-lily-wilting-01",
        facility_id: "facility-vermicompost-01",
        quantity_kg: 30,
        transport_cost: 27,
        processing_cost: 18,
      },
      {
        batch_id: "batch-mixed-dried-01",
        facility_id: "facility-potpourri-01",
        quantity_kg: 20,
        transport_cost: 20,
        processing_cost: 50,
      },
      {
        batch_id: "batch-damaged-01",
        facility_id: "facility-compost-01",
        quantity_kg: 15,
        transport_cost: 6,
        processing_cost: 12,
      },
    ],
    unallocated_batches: [
      {
        batch_id: "batch-rose-fresh-01",
        quantity_kg: 5,
        reason: "capacity_exceeded",
      },
    ],
    total_cost: 191.5,
    solver_status: "partial",
  },
  cost_delta: 25,
  newly_unallocated: [
    {
      batch_id: "batch-rose-fresh-01",
      quantity_kg: 5,
      reason: "capacity_exceeded",
    },
  ],
};
