// Data access layer. Pages only call these functions, never the mock data directly.
// When the backend API is ready, replace the bodies with fetch() calls and keep the
// return types, so no page needs to change.

import {
  baselineReport,
  baselineResult,
  batches,
  facilities,
  PLAN_START,
} from "./mock-data";
import { simulationScenarios } from "./simulation-scenarios";
import type {
  AllocationReport,
  AllocationResult,
  RecoveryFacility,
  SimulationResult,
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

/**
 * Simulation results keyed by the disabled facility ids (sorted, joined with "|";
 * "" means nothing disabled). With a live backend this becomes a POST that takes the
 * list of disabled ids and returns one SimulationResult.
 */
export async function getSimulationScenarios(): Promise<Record<string, SimulationResult>> {
  return simulationScenarios;
}

/** Reference time for "hours left" displays (the planning run start). */
export async function getPlanStart(): Promise<string> {
  return PLAN_START;
}
