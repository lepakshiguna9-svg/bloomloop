// Pure read-only calculations over AppState. No React, no storage.
// Quantity rules (project context, sections 6 and 10):
//   - expected, declared, allocated, collected, received and processed stay separate
//   - material already committed to a collection is never offered to the optimizer again
//   - partner capacity already committed is subtracted before planning

import type { AppState, BloomEvent, Collection, CollectionStatus, DeclaredBatch, Partner } from "./domain";
import { buildTransportCosts } from "./demo/places";
import { DEMO_NOW } from "./demo/seed";
import { greedyAllocate, isCompatible, solve } from "./engine/solver";
import type { AllocationResult, WasteBatch } from "./types";

const round3 = (n: number) => Math.round(n * 1000) / 1000;
const sum = <T>(rows: T[], f: (r: T) => number) => rows.reduce((s, r) => s + f(r), 0);

/** Statuses where the material is still on its way and holds partner capacity. */
const HOLDS_CAPACITY: CollectionStatus[] = ["awaiting_partner", "accepted", "scheduled", "collected", "received"];

export const eventById = (s: AppState, id: string) => s.events.find((e) => e.id === id);
export const partnerById = (s: AppState, id: string) => s.partners.find((p) => p.id === id);
export const batchById = (s: AppState, id: string) => s.batches.find((b) => b.id === id);
export const venueOf = (s: AppState, e: BloomEvent | undefined) => s.venues.find((v) => v.id === e?.venue_id);
export const batchesOf = (s: AppState, eventId: string) => s.batches.filter((b) => b.event_id === eventId);
export const collectionsOf = (s: AppState, pred: (c: Collection) => boolean) => s.collections.filter(pred);

const live = (c: Collection) => c.status !== "rejected";

export function committedKg(s: AppState, batchId: string) {
  return round3(sum(s.collections.filter((c) => c.batch_id === batchId && live(c)), (c) => c.allocated_kg));
}

export function remainingKg(s: AppState, b: DeclaredBatch) {
  return round3(Math.max(0, b.quantity_kg - committedKg(s, b.id)));
}

/** Material waiting for a plan: the uncommitted part of every declared batch. */
export function planningPool(s: AppState): (DeclaredBatch & WasteBatch)[] {
  return s.batches
    .map((b) => ({ ...b, quantity_kg: remainingKg(s, b) }))
    .filter((b) => b.quantity_kg > 0);
}

export function partnerHeldKg(s: AppState, partnerId: string) {
  return round3(
    sum(
      s.collections.filter((c) => c.partner_id === partnerId && HOLDS_CAPACITY.includes(c.status)),
      (c) => c.allocated_kg,
    ),
  );
}

/** Partners as the optimizer should see them: capacity minus what is already committed. */
export function planningPartners(s: AppState, partners: Partner[] = s.partners): Partner[] {
  return partners.map((p) => {
    const free = round3(p.capacity_kg - partnerHeldKg(s, p.id));
    return free > 0 ? { ...p, capacity_kg: free } : { ...p, capacity_kg: 0.001, is_available: false };
  });
}

export function freeCapacityKg(s: AppState) {
  return round3(sum(planningPartners(s).filter((p) => p.is_available), (p) => p.capacity_kg));
}

export function transportCostsFor(s: AppState, batches: (WasteBatch & { event_id: string })[], partners: Partner[]) {
  return buildTransportCosts(batches, (id) => venueOf(s, eventById(s, id)), partners, s.rejected_pairs);
}

export function capacitySnapshot(s: AppState): Record<string, number> {
  return Object.fromEntries(planningPartners(s).map((p) => [p.id, p.is_available ? p.capacity_kg : 0]));
}

/**
 * Full partners are passed to the engine as unavailable, so the engine reports their
 * material as "no compatible facility". Relabel it as "capacity exceeded" when a partner
 * that is online would accept the batch if it had room.
 */
export function explainReasons(
  s: AppState,
  result: AllocationResult,
  batches: (WasteBatch & { event_id: string })[],
  online: Partner[] = s.partners.filter((p) => p.is_available),
): AllocationResult {
  const rejected = new Set(s.rejected_pairs);
  return {
    ...result,
    unallocated_batches: result.unallocated_batches.map((u) => {
      if (u.reason !== "no_compatible_facility") return u;
      const b = batches.find((x) => x.id === u.batch_id);
      const fits = b && online.some((p) => !rejected.has(`${b.id}|${p.id}`) && isCompatible(b, { ...p, is_available: true }));
      return fits ? { ...u, reason: "capacity_exceeded" } : u;
    }),
  };
}

export function runOptimization(s: AppState, horizon = DEMO_NOW) {
  const pool = planningPool(s);
  const partners = planningPartners(s);
  const result = explainReasons(s, solve(pool, partners, transportCostsFor(s, pool, partners), horizon), pool);
  return {
    result,
    pool: Object.fromEntries(pool.map((b) => [b.id, b.quantity_kg])),
    capacity: capacitySnapshot(s),
  };
}

/** First-fit, cheapest-first assignment of the same pool, for comparison only. */
export function runGreedy(s: AppState, horizon = DEMO_NOW): AllocationResult {
  const pool = planningPool(s);
  const partners = planningPartners(s);
  return explainReasons(s, greedyAllocate(pool, partners, transportCostsFor(s, pool, partners), horizon), pool);
}

const differs = (a: Record<string, number>, b: Record<string, number>) => {
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (Math.abs((a[k] ?? 0) - (b[k] ?? 0)) > 1e-6) return true;
  }
  return false;
};

/** A plan is stale when the waste pool or free partner capacity changed after it ran. */
export function isPlanStale(s: AppState, plan: { pool: Record<string, number>; capacity: Record<string, number> }) {
  const pool = Object.fromEntries(planningPool(s).map((b) => [b.id, b.quantity_kg]));
  return differs(pool, plan.pool) || differs(capacitySnapshot(s), plan.capacity);
}

// ---------------------------------------------------------------------------
// BloomTrace: the six separate quantities
// ---------------------------------------------------------------------------

export interface Trace {
  expected: number; // forecast (events only)
  declared: number;
  allocated: number;
  collected: number;
  received: number;
  processed: number;
}

function traceCollections(cs: Collection[]) {
  const liveCs = cs.filter(live);
  return {
    allocated: round3(sum(liveCs, (c) => c.allocated_kg)),
    collected: round3(sum(liveCs, (c) => c.collected_kg ?? 0)),
    received: round3(sum(liveCs, (c) => c.received_kg ?? 0)),
    processed: round3(sum(liveCs, (c) => c.processed_kg ?? 0)),
  };
}

export function traceBatch(s: AppState, b: DeclaredBatch): Omit<Trace, "expected"> {
  return { declared: b.quantity_kg, ...traceCollections(s.collections.filter((c) => c.batch_id === b.id)) };
}

export function traceEvent(s: AppState, e: BloomEvent): Trace {
  return {
    expected: e.forecast.kg,
    declared: round3(sum(batchesOf(s, e.id), (b) => b.quantity_kg)),
    ...traceCollections(s.collections.filter((c) => c.event_id === e.id)),
  };
}

export function traceAll(s: AppState): Trace {
  return {
    expected: round3(sum(s.events.filter((e) => e.status === "completed"), (e) => e.forecast.kg)),
    declared: round3(sum(s.batches, (b) => b.quantity_kg)),
    ...traceCollections(s.collections),
  };
}

export function upcomingEvents(s: AppState) {
  return s.events
    .filter((e) => e.status === "upcoming")
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
}

/** Work waiting at each step of BloomCollect. */
export function actionQueue(s: AppState) {
  const count = (st: CollectionStatus) => s.collections.filter((c) => c.status === st).length;
  return {
    awaiting_partner: count("awaiting_partner"),
    to_schedule: count("accepted"),
    to_collect: count("scheduled"),
    to_receive: count("collected"),
    to_process: count("received"),
    unplanned_kg: round3(sum(planningPool(s), (b) => b.quantity_kg)),
  };
}
