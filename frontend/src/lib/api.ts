// Data access layer. Pages only call these functions, never the mock data directly.
// When the backend API is ready, replace the bodies with fetch() calls and keep the
// return types, so no page needs to change.

import {
  baselineReport,
  baselineResult,
  batches,
  facilities,
  PLAN_START,
  simulationResult,
  simulationScenario,
} from "./mock-data";
import type {
  AllocationReport,
  AllocationResult,
  RecoveryFacility,
  SimulationResult,
  SimulationScenarioInfo,
  WasteBatch,
} from "./types";

export async function getBatches(): Promise<WasteBatch[]> {
  return batches;
}

export async function getFacilities(): Promise<RecoveryFacility[]> {
  return facilities;
}

export async function getAllocation(): Promise<{
  result: AllocationResult;
  report: AllocationReport;
}> {
  return { result: baselineResult, report: baselineReport };
}

export async function getSimulation(): Promise<{
  scenario: SimulationScenarioInfo;
  result: SimulationResult;
}> {
  return { scenario: simulationScenario, result: simulationResult };
}

/** Reference time for "hours left" displays (the planning run start). */
export async function getPlanStart(): Promise<string> {
  return PLAN_START;
}
