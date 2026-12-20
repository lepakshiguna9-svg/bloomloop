// Step 3 of engine verification: solve every fixture with the TypeScript mirror and compare
// with the Python engine. Run: npx tsx scripts/verify-engine.ts
//
// Must match exactly: kg allocated, kg unallocated per reason, total cost, solver status.
// May differ: how kg is split between facilities when two plans cost the same.
// Also checks hard constraints on the TypeScript plan: capacity, compatibility, batch totals.

import { readFileSync } from "node:fs";
import { isCompatible, solve } from "../src/lib/engine/solver";
import type { AllocationResult, RecoveryFacility, TransportCost, WasteBatch } from "../src/lib/types";

interface Fixture {
  inputs: { batches: WasteBatch[]; facilities: RecoveryFacility[]; transport_costs: TransportCost[]; horizon: string };
  result: AllocationResult;
}

const fixtures: Record<string, Fixture> = JSON.parse(
  readFileSync(new URL("./fixtures/engine-expected.json", import.meta.url), "utf-8"),
);

const close = (a: number, b: number) => Math.abs(a - b) < 1e-4;
const kg = (rows: { quantity_kg: number }[]) => rows.reduce((s, r) => s + r.quantity_kg, 0);
const byReason = (r: AllocationResult) => {
  const m: Record<string, number> = {};
  for (const u of r.unallocated_batches) m[u.reason] = (m[u.reason] ?? 0) + u.quantity_kg;
  return m;
};

let failures = 0;
for (const [name, { inputs, result: py }] of Object.entries(fixtures)) {
  const ts = solve(inputs.batches, inputs.facilities, inputs.transport_costs, inputs.horizon);
  const problems: string[] = [];

  if (!close(kg(ts.allocations), kg(py.allocations))) problems.push(`allocated ${kg(ts.allocations)} vs ${kg(py.allocations)}`);
  if (!close(ts.total_cost, py.total_cost)) problems.push(`cost ${ts.total_cost} vs ${py.total_cost}`);
  if (ts.solver_status !== py.solver_status) problems.push(`status ${ts.solver_status} vs ${py.solver_status}`);
  const [rt, rp] = [byReason(ts), byReason(py)];
  for (const k of new Set([...Object.keys(rt), ...Object.keys(rp)])) {
    if (!close(rt[k] ?? 0, rp[k] ?? 0)) problems.push(`unallocated[${k}] ${rt[k] ?? 0} vs ${rp[k] ?? 0}`);
  }

  for (const f of inputs.facilities) {
    const used = kg(ts.allocations.filter((a) => a.facility_id === f.id));
    if (used > f.capacity_kg + 1e-6) problems.push(`${f.id} over capacity: ${used} > ${f.capacity_kg}`);
  }
  for (const a of ts.allocations) {
    const b = inputs.batches.find((x) => x.id === a.batch_id)!;
    const f = inputs.facilities.find((x) => x.id === a.facility_id)!;
    if (!isCompatible(b, f)) problems.push(`incompatible ${a.batch_id} -> ${a.facility_id}`);
  }
  for (const b of inputs.batches) {
    const placed = kg(ts.allocations.filter((a) => a.batch_id === b.id));
    const left = kg(ts.unallocated_batches.filter((u) => u.batch_id === b.id));
    if (!close(placed + left, b.quantity_kg)) problems.push(`${b.id}: ${placed} + ${left} != ${b.quantity_kg}`);
  }

  if (problems.length) {
    failures++;
    console.log(`FAIL ${name}\n  ${problems.join("\n  ")}`);
  } else {
    console.log(`ok   ${name}  allocated=${kg(ts.allocations)} kg  cost=${ts.total_cost}`);
  }
}

console.log(failures ? `\n${failures} case(s) failed` : `\nall ${Object.keys(fixtures).length} cases match`);
process.exit(failures ? 1 : 0);
