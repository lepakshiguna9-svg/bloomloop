// End-to-end check of the demo workflow logic (store actions + selectors), no browser.
// Run: npx tsx scripts/verify-workflow.ts

const mem = new Map<string, string>();
(globalThis as unknown as { window: unknown }).window = {
  localStorage: {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
  },
  addEventListener() {},
  removeEventListener() {},
};

const store = await import("../src/lib/store");
const sel = await import("../src/lib/selectors");

// useAppState is a hook; read state through a tiny action-free accessor instead.
const read = () => JSON.parse(mem.get("bloomloop-demo-state") ?? "null") ?? null;

let failures = 0;
function check(label: string, cond: boolean, detail = "") {
  console.log(`${cond ? "ok  " : "FAIL"} ${label}${detail ? `  (${detail})` : ""}`);
  if (!cond) failures++;
}
const kg = (rows: { quantity_kg: number }[]) => rows.reduce((s, r) => s + r.quantity_kg, 0);

store.resetDemo();
let s = read();
check("seed: 600 kg waiting for a plan", Math.abs(kg(sel.planningPool(s)) - 600) < 1e-6, `${kg(sel.planningPool(s))}`);
check("seed: 550 kg free capacity", Math.abs(sel.freeCapacityKg(s) - 550) < 1e-6, `${sel.freeCapacityKg(s)}`);

const greedy = sel.runGreedy(s);
check("first-fit places less than the optimizer", kg(greedy.allocations) < 550, `${kg(greedy.allocations)} kg`);

// Plan and send
const run = store.runPlan();
check("runPlan ok", run.ok);
s = read();
const plan = s.plans.find((p: { sent: boolean }) => !p.sent);
check("plan places 550 kg", Math.abs(kg(plan.result.allocations) - 550) < 1e-6, `${kg(plan.result.allocations)}`);
check("plan reports 50 kg unplaced", Math.abs(kg(plan.result.unallocated_batches) - 50) < 1e-6);

const sent = store.sendPlan(plan.id);
check("sendPlan ok", sent.ok, sent.ok ? `${sent.value} requests` : sent.error);
const again = store.sendPlan(plan.id);
check("sending the same plan twice is refused", !again.ok);

s = read();
check("after send: only 50 kg left in pool", Math.abs(kg(sel.planningPool(s)) - 50) < 1e-6, `${kg(sel.planningPool(s))}`);
check("after send: no free capacity", sel.freeCapacityKg(s) < 1e-6, `${sel.freeCapacityKg(s)}`);
const rerun = sel.runOptimization(s);
check("replanning cannot double-allocate", kg(rerun.result.allocations) === 0, `${kg(rerun.result.allocations)} kg`);

// Stale plan guard: run a plan, then change capacity, then try to send it.
store.runPlan();
s = read();
const p2 = s.plans.find((p: { sent: boolean }) => !p.sent);
store.updatePartner("partner-greenearth", { capacity_kg: 260 });
const staleSend = store.sendPlan(p2.id);
check("stale plan cannot be sent", !staleSend.ok, staleSend.ok ? "" : staleSend.error);
store.updatePartner("partner-greenearth", { capacity_kg: 200 });

const tooSmall = store.updatePartner("partner-sugandh", { capacity_kg: 10 });
check("capacity cannot drop below committed", !tooSmall.ok);

// Walk one request through every step
s = read();
const cols = s.collections.filter((c: { status: string }) => c.status === "awaiting_partner");
const first = cols[0];
check("collect before accept is refused", !store.recordCollected(first.id, 1).ok);
check("accept", store.respondToRequest(first.id, true).ok);
check("schedule without collector refused", !store.schedulePickup(first.id, "2026-12-20T12:00:00+05:30", " ").ok);
check("schedule after collect-by refused", !store.schedulePickup(first.id, "2027-01-30T12:00:00+05:30", "X").ok);
check("schedule", store.schedulePickup(first.id, "2026-12-20T12:00:00+05:30", "Telangana Green Logistics").ok);
check("collect more than allocated refused", !store.recordCollected(first.id, first.allocated_kg + 1).ok);
check("collect", store.recordCollected(first.id, first.allocated_kg - 2).ok);
check("receive more than collected refused", !store.confirmReceived(first.id, first.allocated_kg).ok);
check("receive", store.confirmReceived(first.id, first.allocated_kg - 2).ok);
check("process", store.confirmProcessed(first.id, first.allocated_kg - 3, "Compost").ok);

s = read();
const t = sel.traceAll(s);
check(
  "trace keeps stages separate",
  t.allocated > t.collected && t.collected >= t.received && t.received >= t.processed,
  `alloc ${t.allocated} col ${t.collected} rec ${t.received} proc ${t.processed}`,
);

// Rejection returns material to the pool and excludes that partner next time.
const second = cols[1];
const poolBefore = kg(sel.planningPool(s));
check("reject", store.respondToRequest(second.id, false, "Full this week").ok);
s = read();
check("rejected kg returns to pool", Math.abs(kg(sel.planningPool(s)) - (poolBefore + second.allocated_kg)) < 1e-6);
const after = sel.runOptimization(s);
check(
  "rejecting partner not offered the same batch again",
  !after.result.allocations.some((a) => a.batch_id === second.batch_id && a.facility_id === second.partner_id),
);

// Events and declarations
const ev = store.createEvent({
  name: "Test wedding",
  type: "wedding",
  venue_id: "venue-kukatpally",
  date: "2026-12-19T19:00:00+05:30",
  guest_count: 400,
  decoration: "standard",
  flowers: [],
});
check("create past event", ev.ok);
s = read();
const created = s.events.find((e: { id: string }) => ev.ok && e.id === ev.value);
check("past event is completed", created?.status === "completed");
check("reference forecast is 137 kg", created?.forecast.kg === 137, `${created?.forecast.kg}`);
check(
  "declaration with collect-by before event refused",
  !store.declareWaste(created.id, [{ flower_types: ["rose"], condition: "fresh", quantity_kg: 5, available_until: "2026-12-19T10:00:00+05:30" }]).ok,
);
check(
  "declaration ok",
  store.declareWaste(created.id, [{ flower_types: ["rose"], condition: "fresh", quantity_kg: 5, available_until: "2026-12-21T10:00:00+05:30" }]).ok,
);

console.log(failures ? `\n${failures} check(s) failed` : "\nall workflow checks passed");
process.exit(failures ? 1 : 0);
