// Local mirror of the backend optimizer (optimization/graph.py + solver.py + simulator.py).
//
// Why this exists: the Python engine runs on AWS Lambda, but that API is not deployed yet.
// This file lets the demo run real min-cost flow in the browser on the same rules:
//   - same network (source -> batch -> facility -> sink, plus a high-penalty "dump" edge per batch)
//   - same compatibility rules, same gram/cost integer scaling, same unallocated reasons
// Because the dump penalty dwarfs every real cost, the solver first maximises the kg recovered
// and only then minimises cost. When several plans tie on cost, this solver may pick a
// different (equally optimal) split than NetworkX; totals match. Verified by
// scripts/verify-engine.mjs against outputs from the Python engine.
//
// Replace calls to solve()/simulate() with the backend endpoints once they exist.
// Keep this file free of path aliases so Node can run it directly in the verify script.

import type {
  AllocationEdge,
  AllocationResult,
  RecoveryFacility,
  SimulationResult,
  SimulationScenario,
  TransportCost,
  UnallocatedBatch,
  UnallocatedReason,
  WasteBatch,
} from "../types";

const GRAMS_PER_KG = 1_000;
const COST_SCALE = 100_000;
const DUMP_PENALTY = 10_000_000_000;

const kgToGrams = (kg: number) => Math.max(1, Math.round(kg * GRAMS_PER_KG));
const round6 = (n: number) => Math.round(n * 1e6) / 1e6;
const gramsToKg = (g: number) => round6(g / GRAMS_PER_KG);
const costToInt = (costPerKg: number) => Math.max(0, Math.round(costPerKg * COST_SCALE));

export function isCompatible(batch: WasteBatch, facility: RecoveryFacility): boolean {
  if (!facility.is_available) return false;
  if (!facility.accepted_conditions.includes(batch.condition)) return false;
  if (
    facility.accepted_flower_types.length > 0 &&
    !batch.flower_types.some((t) => facility.accepted_flower_types.includes(t))
  ) {
    return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// Min-cost flow (successive shortest paths with Bellman-Ford / SPFA).
// Graphs here are tiny (tens of nodes), so simplicity beats speed.
// ---------------------------------------------------------------------------

interface Edge {
  to: number;
  cap: number;
  cost: number;
  rev: number;
}

class FlowNetwork {
  adj: Edge[][] = [];

  addNode(): number {
    this.adj.push([]);
    return this.adj.length - 1;
  }

  /** Returns [from, index] so the caller can read the edge's flow later. */
  addEdge(from: number, to: number, cap: number, cost: number): [number, number] {
    this.adj[from].push({ to, cap, cost, rev: this.adj[to].length });
    this.adj[to].push({ to: from, cap: 0, cost: -cost, rev: this.adj[from].length - 1 });
    return [from, this.adj[from].length - 1];
  }

  /** Push up to `need` units from s to t at minimum cost. */
  run(s: number, t: number, need: number) {
    const n = this.adj.length;
    let sent = 0;
    while (sent < need) {
      const dist = new Array<number>(n).fill(Infinity);
      const inQueue = new Array<boolean>(n).fill(false);
      const prevNode = new Array<number>(n).fill(-1);
      const prevEdge = new Array<number>(n).fill(-1);
      dist[s] = 0;
      const queue = [s];
      inQueue[s] = true;
      while (queue.length > 0) {
        const u = queue.shift()!;
        inQueue[u] = false;
        this.adj[u].forEach((e, i) => {
          if (e.cap > 0 && dist[u] + e.cost < dist[e.to]) {
            dist[e.to] = dist[u] + e.cost;
            prevNode[e.to] = u;
            prevEdge[e.to] = i;
            if (!inQueue[e.to]) {
              queue.push(e.to);
              inQueue[e.to] = true;
            }
          }
        });
      }
      if (dist[t] === Infinity) break;

      let push = need - sent;
      for (let v = t; v !== s; v = prevNode[v]) {
        push = Math.min(push, this.adj[prevNode[v]][prevEdge[v]].cap);
      }
      for (let v = t; v !== s; v = prevNode[v]) {
        const e = this.adj[prevNode[v]][prevEdge[v]];
        e.cap -= push;
        this.adj[v][e.rev].cap += push;
      }
      sent += push;
    }
  }

  /** Flow on an edge = capacity already returned on its reverse edge. */
  flow([from, index]: [number, number]): number {
    const e = this.adj[from][index];
    return this.adj[e.to][e.rev].cap;
  }
}

// ---------------------------------------------------------------------------
// solve(): mirrors optimization.solver.solve
// ---------------------------------------------------------------------------

export function solve(
  batches: WasteBatch[],
  facilities: RecoveryFacility[],
  transportCosts: TransportCost[],
  planningHorizonEnd: string,
): AllocationResult {
  if (batches.length === 0 || facilities.length === 0) {
    return {
      allocations: [],
      unallocated_batches: batches.map((b) => ({
        batch_id: b.id,
        quantity_kg: b.quantity_kg,
        reason: "no_compatible_facility",
      })),
      total_cost: 0,
      solver_status: "empty",
    };
  }

  const horizon = Date.parse(planningHorizonEnd);
  const expired = batches.filter((b) => Date.parse(b.available_until) < horizon);
  const active = batches.filter((b) => Date.parse(b.available_until) >= horizon);

  const tc = new Map(transportCosts.map((t) => [`${t.batch_id}|${t.facility_id}`, t.cost_per_kg]));
  const proc = new Map(facilities.map((f) => [f.id, f.processing_cost_per_kg]));

  const net = new FlowNetwork();
  const source = net.addNode();
  const sink = net.addNode();
  const facilityNode = new Map<string, number>();
  const supply = new Map<string, number>();
  const dumpOnly = new Set<string>();
  const batchEdges: { batchId: string; facilityId: string; ref: [number, number] }[] = [];
  let totalSupply = 0;

  for (const b of active) {
    const grams = kgToGrams(b.quantity_kg);
    supply.set(b.id, grams);
    totalSupply += grams;
    const node = net.addNode();
    net.addEdge(source, node, grams, 0);
    net.addEdge(node, sink, grams, DUMP_PENALTY);

    let hasFacilityEdge = false;
    for (const f of facilities) {
      if (!isCompatible(b, f)) continue;
      const transport = tc.get(`${b.id}|${f.id}`);
      if (transport === undefined) continue; // never invent transport costs
      let fNode = facilityNode.get(f.id);
      if (fNode === undefined) {
        fNode = net.addNode();
        facilityNode.set(f.id, fNode);
      }
      const ref = net.addEdge(
        node,
        fNode,
        Math.min(grams, kgToGrams(f.capacity_kg)),
        costToInt(transport + f.processing_cost_per_kg),
      );
      batchEdges.push({ batchId: b.id, facilityId: f.id, ref });
      hasFacilityEdge = true;
    }
    if (!hasFacilityEdge) dumpOnly.add(b.id);
  }

  for (const f of facilities) {
    const fNode = facilityNode.get(f.id);
    if (fNode !== undefined) net.addEdge(fNode, sink, kgToGrams(f.capacity_kg), 0);
  }

  net.run(source, sink, totalSupply);

  const allocations: AllocationEdge[] = [];
  const placed = new Map<string, number>();
  for (const { batchId, facilityId, ref } of batchEdges) {
    const grams = net.flow(ref);
    if (grams <= 0) continue;
    const kg = gramsToKg(grams);
    allocations.push({
      batch_id: batchId,
      facility_id: facilityId,
      quantity_kg: kg,
      transport_cost: round6((tc.get(`${batchId}|${facilityId}`) ?? 0) * kg),
      processing_cost: round6((proc.get(facilityId) ?? 0) * kg),
    });
    placed.set(batchId, (placed.get(batchId) ?? 0) + grams);
  }

  const unallocated: UnallocatedBatch[] = expired.map((b) => ({
    batch_id: b.id,
    quantity_kg: b.quantity_kg,
    reason: "past_deadline",
  }));

  for (const b of active) {
    const leftover = (supply.get(b.id) ?? 0) - (placed.get(b.id) ?? 0);
    if (leftover <= 0) continue;
    let reason: UnallocatedReason = dumpOnly.has(b.id) ? "no_compatible_facility" : "capacity_exceeded";
    if (!transportCosts.some((t) => t.batch_id === b.id)) reason = "no_transport_cost";
    unallocated.push({ batch_id: b.id, quantity_kg: gramsToKg(leftover), reason });
  }

  const totalCost = allocations.reduce((s, a) => s + a.transport_cost + a.processing_cost, 0);
  const status =
    unallocated.length > 0 ? "partial" : allocations.length === 0 ? "empty" : "optimal";

  return {
    allocations,
    unallocated_batches: unallocated,
    total_cost: round6(totalCost),
    solver_status: status,
  };
}

// ---------------------------------------------------------------------------
// simulate(): mirrors optimization.simulator.simulate (never mutates inputs)
// ---------------------------------------------------------------------------

export function applyScenario(
  facilities: RecoveryFacility[],
  scenario: SimulationScenario,
): RecoveryFacility[] {
  return facilities.map((f) => ({
    ...f,
    is_available: scenario.disabled_facility_ids.includes(f.id) ? false : f.is_available,
    capacity_kg: scenario.capacity_overrides[f.id] ?? f.capacity_kg,
  }));
}

function allocatedByBatch(result: AllocationResult): Map<string, number> {
  const m = new Map<string, number>();
  for (const a of result.allocations) m.set(a.batch_id, (m.get(a.batch_id) ?? 0) + a.quantity_kg);
  return m;
}

export function compareResults(
  baseline: AllocationResult,
  scenario: AllocationResult,
): SimulationResult {
  const before = allocatedByBatch(baseline);
  const after = allocatedByBatch(scenario);
  const newly: UnallocatedBatch[] = [];
  for (const id of new Set([...before.keys(), ...after.keys()])) {
    const delta = (before.get(id) ?? 0) - (after.get(id) ?? 0);
    if (delta > 1e-9) newly.push({ batch_id: id, quantity_kg: round6(delta), reason: "capacity_exceeded" });
  }
  return {
    baseline,
    scenario,
    cost_delta: round6(scenario.total_cost - baseline.total_cost),
    newly_unallocated: newly,
  };
}

export function simulate(
  batches: WasteBatch[],
  facilities: RecoveryFacility[],
  transportCosts: TransportCost[],
  scenario: SimulationScenario,
  planningHorizonEnd: string,
): SimulationResult {
  const baseline = solve(batches, facilities, transportCosts, planningHorizonEnd);
  const patched = solve(batches, applyScenario(facilities, scenario), transportCosts, planningHorizonEnd);
  return compareResults(baseline, patched);
}

// ---------------------------------------------------------------------------
// Greedy baseline: what a first-come, nearest-cheapest assignment would do.
// Used only to show what the optimizer adds. Not part of the backend engine.
// ---------------------------------------------------------------------------

export function greedyAllocate(
  batches: WasteBatch[],
  facilities: RecoveryFacility[],
  transportCosts: TransportCost[],
  planningHorizonEnd: string,
): AllocationResult {
  const horizon = Date.parse(planningHorizonEnd);
  const tc = new Map(transportCosts.map((t) => [`${t.batch_id}|${t.facility_id}`, t.cost_per_kg]));
  const remaining = new Map(facilities.map((f) => [f.id, kgToGrams(f.capacity_kg)]));
  const allocations: AllocationEdge[] = [];
  const unallocated: UnallocatedBatch[] = [];

  for (const b of batches) {
    if (Date.parse(b.available_until) < horizon) {
      unallocated.push({ batch_id: b.id, quantity_kg: b.quantity_kg, reason: "past_deadline" });
      continue;
    }
    const options = facilities
      .filter((f) => isCompatible(b, f) && tc.has(`${b.id}|${f.id}`))
      .map((f) => ({ f, perKg: tc.get(`${b.id}|${f.id}`)! + f.processing_cost_per_kg }))
      .sort((x, y) => x.perKg - y.perKg);

    let left = kgToGrams(b.quantity_kg);
    for (const { f } of options) {
      const room = remaining.get(f.id) ?? 0;
      const take = Math.min(left, room);
      if (take <= 0) continue;
      remaining.set(f.id, room - take);
      left -= take;
      const kg = gramsToKg(take);
      allocations.push({
        batch_id: b.id,
        facility_id: f.id,
        quantity_kg: kg,
        transport_cost: round6(tc.get(`${b.id}|${f.id}`)! * kg),
        processing_cost: round6(f.processing_cost_per_kg * kg),
      });
      if (left === 0) break;
    }
    if (left > 0) {
      const reason: UnallocatedReason = !transportCosts.some((t) => t.batch_id === b.id)
        ? "no_transport_cost"
        : options.length === 0
          ? "no_compatible_facility"
          : "capacity_exceeded";
      unallocated.push({ batch_id: b.id, quantity_kg: gramsToKg(left), reason });
    }
  }

  const totalCost = allocations.reduce((s, a) => s + a.transport_cost + a.processing_cost, 0);
  return {
    allocations,
    unallocated_batches: unallocated,
    total_cost: round6(totalCost),
    solver_status: unallocated.length > 0 ? "partial" : allocations.length ? "optimal" : "empty",
  };
}
