// Demo state store: localStorage-backed, shared by every page through useAppState().
// This stands in for the DynamoDB-backed REST API. Each action below maps to one
// future endpoint; keep the validation rules when you move them server side.

import { useSyncExternalStore } from "react";
import type {
  AppState,
  BloomEvent,
  Collection,
  CollectionStatus,
  DeclaredBatch,
  DecorationLevel,
  EventType,
  FlowerLine,
  Partner,
  Role,
} from "./domain";
import { DEMO_NOW, STATE_VERSION, createSeed } from "./demo/seed";
import { forecastWaste } from "./forecast";
import { batchById, eventById, isPlanStale, partnerHeldKg, remainingKg, runOptimization } from "./selectors";
import type { Condition } from "./types";

const KEY = "bloomloop-demo-state";
const serverSnapshot = createSeed();
let state: AppState | null = null;
const listeners = new Set<() => void>();

function read(): AppState {
  if (state) return state;
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as AppState) : null;
    state = parsed && parsed.version === STATE_VERSION ? parsed : createSeed();
  } catch {
    state = createSeed();
  }
  return state;
}

function write(next: AppState) {
  state = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage full or blocked: keep working in memory for this tab.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      state = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, read, () => serverSnapshot);
}

export type ActionResult<T = undefined> = { ok: true; value: T } | { ok: false; error: string };
const ok = <T>(value: T): ActionResult<T> => ({ ok: true, value });
const fail = (error: string): ActionResult<never> => ({ ok: false, error });

const newId = (prefix: string) => `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
/** Demo clock plus the real time elapsed since this page loaded, so actions stay in order. */
const loadedAt = Date.now();
const nowIso = () => new Date(Date.parse(DEMO_NOW) + (Date.now() - loadedAt)).toISOString();

function update(fn: (s: AppState) => AppState) {
  write(fn(read()));
}

function patchCollection(id: string, status: CollectionStatus, patch: Partial<Collection>, note?: string) {
  update((s) => ({
    ...s,
    collections: s.collections.map((c) =>
      c.id === id ? { ...c, ...patch, status, history: [...c.history, { status, at: nowIso(), note }] } : c,
    ),
  }));
}

const findCollection = (id: string) => read().collections.find((c) => c.id === id);

const positive = (n: number) => Number.isFinite(n) && n > 0;

// ---------------------------------------------------------------------------
// Session
// ---------------------------------------------------------------------------

export function setRole(role: Role) {
  update((s) => ({ ...s, role }));
}

export function resetDemo() {
  write(createSeed());
}

// ---------------------------------------------------------------------------
// Events and declarations
// ---------------------------------------------------------------------------

export interface NewEventInput {
  name: string;
  type: EventType;
  venue_id: string;
  date: string;
  guest_count: number;
  decoration: DecorationLevel;
  flowers: FlowerLine[];
}

export function createEvent(input: NewEventInput): ActionResult<string> {
  if (!input.name.trim()) return fail("Give the event a name.");
  if (!read().venues.some((v) => v.id === input.venue_id)) return fail("Choose a venue.");
  if (Number.isNaN(Date.parse(input.date))) return fail("Choose the event date and time.");
  if (!Number.isInteger(input.guest_count) || input.guest_count <= 0) return fail("Guest count must be a whole number above 0.");
  const flowers = input.flowers.filter((f) => f.flower_type && f.quantity_kg > 0);
  const event: BloomEvent = {
    id: newId("evt"),
    ...input,
    name: input.name.trim(),
    flowers,
    forecast: forecastWaste({ ...input, flowers }),
    status: Date.parse(input.date) <= Date.parse(DEMO_NOW) ? "completed" : "upcoming",
    created_at: nowIso(),
  };
  update((s) => ({ ...s, events: [...s.events, event] }));
  return ok(event.id);
}

export function markCompleted(eventId: string) {
  update((s) => ({
    ...s,
    events: s.events.map((e) => (e.id === eventId ? { ...e, status: "completed" } : e)),
  }));
}

export interface DeclarationLine {
  flower_types: string[];
  condition: Condition;
  quantity_kg: number;
  available_until: string;
  notes?: string;
}

export function declareWaste(eventId: string, lines: DeclarationLine[]): ActionResult<number> {
  const s = read();
  const event = eventById(s, eventId);
  if (!event) return fail("Event not found.");
  if (event.status !== "completed") return fail("Mark the event as completed before declaring waste.");
  if (lines.length === 0) return fail("Add at least one batch.");

  const from = new Date(event.date).toISOString();
  for (const [i, l] of lines.entries()) {
    const n = i + 1;
    if (l.flower_types.length === 0) return fail(`Batch ${n}: pick at least one flower type.`);
    if (!positive(l.quantity_kg)) return fail(`Batch ${n}: quantity must be more than 0 kg.`);
    if (!(Date.parse(l.available_until) > Date.parse(from))) return fail(`Batch ${n}: the collect-by time must be after the event ends.`);
  }

  const venue = s.venues.find((v) => v.id === event.venue_id);
  const batches: DeclaredBatch[] = lines.map((l) => ({
    id: newId("bat"),
    event_id: eventId,
    flower_types: l.flower_types,
    condition: l.condition,
    quantity_kg: Math.round(l.quantity_kg * 1000) / 1000,
    available_from: from,
    available_until: new Date(l.available_until).toISOString(),
    source_location: venue ? `${venue.name}, ${venue.area}` : "",
    declared_at: nowIso(),
    notes: l.notes?.trim() || undefined,
  }));
  update((st) => ({ ...st, batches: [...st.batches, ...batches] }));
  return ok(batches.length);
}

// ---------------------------------------------------------------------------
// Partners
// ---------------------------------------------------------------------------

export function updatePartner(
  id: string,
  patch: Partial<Pick<Partner, "capacity_kg" | "is_available" | "accepted_conditions">>,
): ActionResult<undefined> {
  const s = read();
  if (patch.capacity_kg !== undefined) {
    if (!positive(patch.capacity_kg)) return fail("Capacity must be more than 0 kg.");
    const held = partnerHeldKg(s, id);
    if (patch.capacity_kg < held) return fail(`Capacity cannot go below the ${held} kg already committed to this partner.`);
  }
  if (patch.accepted_conditions && patch.accepted_conditions.length === 0) return fail("Accept at least one condition.");
  update((st) => ({ ...st, partners: st.partners.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));
  return ok(undefined);
}

// ---------------------------------------------------------------------------
// BloomOptimize: run and send a plan
// ---------------------------------------------------------------------------

export function runPlan(): ActionResult<string> {
  const s = read();
  const { result, pool, capacity } = runOptimization(s);
  if (Object.keys(pool).length === 0) return fail("No declared waste is waiting for a plan.");
  const plan = { id: newId("plan"), created_at: nowIso(), result, pool, capacity, sent: false };
  update((st) => ({ ...st, plans: [...st.plans.filter((p) => p.sent), plan] }));
  return ok(plan.id);
}

export function sendPlan(planId: string): ActionResult<number> {
  const s = read();
  const plan = s.plans.find((p) => p.id === planId);
  if (!plan) return fail("Plan not found.");
  if (plan.sent) return fail("This plan was already sent.");
  if (isPlanStale(s, plan)) return fail("Declarations or commitments changed since this plan ran. Run the optimizer again.");

  const created: Collection[] = [];
  for (const a of plan.result.allocations) {
    const b = batchById(s, a.batch_id);
    if (!b) return fail(`Batch ${a.batch_id} no longer exists. Run the optimizer again.`);
    if (a.quantity_kg > remainingKg(s, b) + 1e-6) return fail("Some material is already committed. Run the optimizer again.");
    const at = nowIso();
    created.push({
      id: newId("col"),
      plan_id: plan.id,
      batch_id: a.batch_id,
      event_id: b.event_id,
      partner_id: a.facility_id,
      allocated_kg: a.quantity_kg,
      status: "awaiting_partner",
      history: [{ status: "awaiting_partner", at, note: "Recovery request sent" }],
    });
  }
  update((st) => ({
    ...st,
    plans: st.plans.map((p) => (p.id === planId ? { ...p, sent: true } : p)),
    collections: [...st.collections, ...created],
  }));
  return ok(created.length);
}

// ---------------------------------------------------------------------------
// BloomCollect and BloomTrace: each step checks the one before it
// ---------------------------------------------------------------------------

function requireStatus(id: string, expected: CollectionStatus): ActionResult<Collection> {
  const c = findCollection(id);
  if (!c) return fail("Collection not found.");
  if (c.status !== expected) return fail("This request already moved on. Refresh the page.");
  return ok(c);
}

export function respondToRequest(id: string, accept: boolean, note?: string): ActionResult<undefined> {
  const r = requireStatus(id, "awaiting_partner");
  if (!r.ok) return r;
  if (accept) {
    patchCollection(id, "accepted", {}, note || "Partner accepted");
  } else {
    patchCollection(id, "rejected", {}, note || "Partner rejected");
    // The material returns to the planning pool; this partner is not offered it again.
    update((s) => ({ ...s, rejected_pairs: [...s.rejected_pairs, `${r.value.batch_id}|${r.value.partner_id}`] }));
  }
  return ok(undefined);
}

export function schedulePickup(id: string, pickupAt: string, collector: string): ActionResult<undefined> {
  const r = requireStatus(id, "accepted");
  if (!r.ok) return r;
  if (Number.isNaN(Date.parse(pickupAt))) return fail("Choose a pickup time.");
  if (!collector.trim()) return fail("Name the collection partner.");
  const batch = batchById(read(), r.value.batch_id);
  if (batch && Date.parse(pickupAt) > Date.parse(batch.available_until)) {
    return fail("Pickup is after the batch's collect-by time.");
  }
  patchCollection(id, "scheduled", { pickup_at: new Date(pickupAt).toISOString(), collector: collector.trim() }, `Pickup by ${collector.trim()}`);
  return ok(undefined);
}

export function recordCollected(id: string, kg: number): ActionResult<undefined> {
  const r = requireStatus(id, "scheduled");
  if (!r.ok) return r;
  if (!positive(kg)) return fail("Enter the weight collected, more than 0 kg.");
  if (kg > r.value.allocated_kg) return fail(`Cannot collect more than the ${r.value.allocated_kg} kg allocated.`);
  patchCollection(id, "collected", { collected_kg: kg }, `${kg} kg weighed at pickup`);
  return ok(undefined);
}

export function confirmReceived(id: string, kg: number): ActionResult<undefined> {
  const r = requireStatus(id, "collected");
  if (!r.ok) return r;
  if (!positive(kg)) return fail("Enter the weight received, more than 0 kg.");
  if (kg > (r.value.collected_kg ?? 0)) return fail(`Cannot receive more than the ${r.value.collected_kg} kg collected.`);
  patchCollection(id, "received", { received_kg: kg }, `${kg} kg at intake`);
  return ok(undefined);
}

export function confirmProcessed(id: string, kg: number, output: string): ActionResult<undefined> {
  const r = requireStatus(id, "received");
  if (!r.ok) return r;
  if (!Number.isFinite(kg) || kg < 0) return fail("Enter the weight processed, 0 kg or more.");
  if (kg > (r.value.received_kg ?? 0)) return fail(`Cannot process more than the ${r.value.received_kg} kg received.`);
  if (!output.trim()) return fail("Say what the material became.");
  patchCollection(id, "processed", { processed_kg: kg, output: output.trim() }, `${kg} kg processed into ${output.trim().toLowerCase()}`);
  return ok(undefined);
}
