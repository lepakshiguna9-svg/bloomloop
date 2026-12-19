// Types mirror the backend contracts in optimization/models.py (snake_case on purpose,
// so API responses can be used as-is once the backend exposes them).

export type Condition = "fresh" | "wilting" | "dried" | "damaged";

export interface WasteBatch {
  id: string;
  flower_types: string[];
  quantity_kg: number;
  condition: Condition;
  available_from: string; // ISO datetime
  available_until: string; // ISO datetime
  source_location: string;
}

export interface RecoveryFacility {
  id: string;
  name: string;
  accepted_flower_types: string[]; // empty = all types
  accepted_conditions: Condition[];
  capacity_kg: number;
  processing_cost_per_kg: number;
  location: string;
  is_available: boolean;
}

export interface AllocationEdge {
  batch_id: string;
  facility_id: string;
  quantity_kg: number;
  transport_cost: number;
  processing_cost: number;
}

export type UnallocatedReason =
  | "no_compatible_facility"
  | "capacity_exceeded"
  | "past_deadline"
  | "no_transport_cost";

export interface UnallocatedBatch {
  batch_id: string;
  quantity_kg: number;
  reason: UnallocatedReason;
}

export type SolverStatus = "optimal" | "partial" | "empty";

export interface AllocationResult {
  allocations: AllocationEdge[];
  unallocated_batches: UnallocatedBatch[];
  total_cost: number;
  solver_status: SolverStatus;
}

export interface AllocationReport {
  total_generated_kg: number;
  total_allocated_kg: number;
  total_unallocated_kg: number;
  recovery_percentage: number;
  total_transport_cost: number;
  total_processing_cost: number;
  total_cost: number;
  solver_status: SolverStatus;
  facility_utilization: Record<string, number>; // facility_id -> kg received
}

export interface SimulationResult {
  baseline: AllocationResult;
  scenario: AllocationResult;
  cost_delta: number;
  newly_unallocated: UnallocatedBatch[];
}

export interface SimulationScenarioInfo {
  label: string;
  disabled_facility_ids: string[];
}
