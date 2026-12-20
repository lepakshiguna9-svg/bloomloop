// SYNTHETIC demo data (project context, section 12). Not real events, partners or results.
// Three completed weddings declare 600 kg against 550 kg of available partner capacity,
// so the optimizer has to leave some material unallocated and explain why.

import type { AppState, BloomEvent, Collection, DeclaredBatch, Partner } from "../domain";
import { forecastWaste } from "../forecast";
import { transportCostPerKg, venues } from "./places";

/** Fixed demo clock so the demo is the same every time it is opened. */
export const DEMO_NOW = "2026-12-20T09:00:00+05:30";

export const STATE_VERSION = 1;

function event(e: Omit<BloomEvent, "forecast">): BloomEvent {
  return { ...e, forecast: forecastWaste(e) };
}

const events: BloomEvent[] = [
  event({
    id: "evt-kumar-iyer",
    name: "Kumar and Iyer reception",
    type: "reception",
    venue_id: "venue-gachibowli",
    date: "2026-12-13T19:00:00+05:30",
    guest_count: 350,
    decoration: "standard",
    flowers: [
      { flower_type: "rose", quantity_kg: 50 },
      { flower_type: "marigold", quantity_kg: 50 },
    ],
    status: "completed",
    created_at: "2026-12-01T10:00:00+05:30",
  }),
  event({
    id: "evt-wedding-a",
    name: "Wedding A: Reddy and Sharma",
    type: "wedding",
    venue_id: "venue-kukatpally",
    date: "2026-12-18T19:00:00+05:30",
    guest_count: 800,
    decoration: "grand",
    flowers: [
      { flower_type: "rose", quantity_kg: 90 },
      { flower_type: "marigold", quantity_kg: 100 },
      { flower_type: "jasmine", quantity_kg: 32 },
    ],
    status: "completed",
    created_at: "2026-12-05T11:00:00+05:30",
  }),
  event({
    id: "evt-wedding-b",
    name: "Wedding B: Rao and Menon",
    type: "wedding",
    venue_id: "venue-secunderabad",
    date: "2026-12-19T11:00:00+05:30",
    guest_count: 500,
    decoration: "standard",
    flowers: [
      { flower_type: "rose", quantity_kg: 60 },
      { flower_type: "marigold", quantity_kg: 70 },
      { flower_type: "lily", quantity_kg: 37 },
    ],
    status: "completed",
    created_at: "2026-12-06T09:30:00+05:30",
  }),
  event({
    id: "evt-wedding-c",
    name: "Wedding C: Naidu and Patel",
    type: "wedding",
    venue_id: "venue-lbnagar",
    date: "2026-12-19T19:30:00+05:30",
    guest_count: 1200,
    decoration: "grand",
    flowers: [
      { flower_type: "marigold", quantity_kg: 140 },
      { flower_type: "rose", quantity_kg: 90 },
      { flower_type: "tuberose", quantity_kg: 48 },
    ],
    status: "completed",
    created_at: "2026-12-07T16:00:00+05:30",
  }),
  event({
    id: "evt-engagement-d",
    name: "Varma engagement",
    type: "engagement",
    venue_id: "venue-madhapur",
    date: "2026-12-27T18:00:00+05:30",
    guest_count: 300,
    decoration: "standard",
    flowers: [],
    status: "upcoming",
    created_at: "2026-12-15T12:00:00+05:30",
  }),
];

function batch(
  id: string,
  event_id: string,
  flower_types: string[],
  condition: DeclaredBatch["condition"],
  quantity_kg: number,
  available_from: string,
  available_until: string,
): DeclaredBatch {
  const venue = venues.find((v) => v.id === events.find((e) => e.id === event_id)?.venue_id);
  return {
    id,
    event_id,
    flower_types,
    condition,
    quantity_kg,
    available_from,
    available_until,
    source_location: venue ? `${venue.name}, ${venue.area}` : "",
    declared_at: available_from,
  };
}

const A_END = "2026-12-19T00:30:00+05:30";
const B_END = "2026-12-19T16:00:00+05:30";
const C_END = "2026-12-20T01:00:00+05:30";

const batches: DeclaredBatch[] = [
  // Kumar and Iyer reception: already collected and processed last week.
  batch("ki-fresh", "evt-kumar-iyer", ["rose"], "fresh", 30, "2026-12-14T00:00:00+05:30", "2026-12-15T00:00:00+05:30"),
  batch("ki-wilt", "evt-kumar-iyer", ["marigold"], "wilting", 55, "2026-12-14T00:00:00+05:30", "2026-12-15T12:00:00+05:30"),
  // Wedding A: 210 kg declared (forecast 200 kg).
  batch("a-fresh", "evt-wedding-a", ["rose"], "fresh", 60, A_END, "2026-12-20T18:00:00+05:30"),
  batch("a-wilt", "evt-wedding-a", ["marigold"], "wilting", 100, A_END, "2026-12-21T12:00:00+05:30"),
  batch("a-dmg", "evt-wedding-a", ["rose", "jasmine"], "damaged", 50, A_END, "2026-12-21T12:00:00+05:30"),
  // Wedding B: 140 kg declared (forecast 150 kg).
  batch("b-fresh", "evt-wedding-b", ["lily", "rose"], "fresh", 40, B_END, "2026-12-20T20:00:00+05:30"),
  batch("b-wilt", "evt-wedding-b", ["marigold"], "wilting", 60, B_END, "2026-12-21T16:00:00+05:30"),
  batch("b-dried", "evt-wedding-b", ["rose"], "dried", 40, B_END, "2026-12-23T16:00:00+05:30"),
  // Wedding C: 250 kg declared (forecast 250 kg).
  batch("c-fresh", "evt-wedding-c", ["rose"], "fresh", 50, C_END, "2026-12-21T09:00:00+05:30"),
  batch("c-wilt", "evt-wedding-c", ["marigold", "tuberose"], "wilting", 120, C_END, "2026-12-22T09:00:00+05:30"),
  batch("c-dmg", "evt-wedding-c", ["marigold"], "damaged", 80, C_END, "2026-12-22T09:00:00+05:30"),
];

const partners: Partner[] = [
  {
    id: "partner-rebloom",
    name: "ReBloom Floral Reuse",
    kind: "reuse",
    accepted_flower_types: ["rose", "lily", "jasmine", "tuberose"],
    accepted_conditions: ["fresh"],
    capacity_kg: 100,
    processing_cost_per_kg: 0.5,
    location: "Banjara Hills",
    service_area: "West and central Hyderabad",
    is_available: true,
    lat: 17.4156,
    lon: 78.4347,
  },
  {
    id: "partner-sugandh",
    name: "Sugandh Incense and Dyes",
    kind: "upcycle",
    accepted_flower_types: ["marigold", "rose", "jasmine", "tuberose"],
    accepted_conditions: ["fresh", "wilting", "dried"],
    capacity_kg: 250,
    processing_cost_per_kg: 1.2,
    location: "Uppal",
    service_area: "All of Hyderabad",
    is_available: true,
    lat: 17.4058,
    lon: 78.5591,
  },
  {
    id: "partner-greenearth",
    name: "GreenEarth Compost Works",
    kind: "compost",
    accepted_flower_types: [],
    accepted_conditions: ["wilting", "dried", "damaged"],
    capacity_kg: 200,
    processing_cost_per_kg: 0.6,
    location: "Medchal",
    service_area: "North Hyderabad and Secunderabad",
    is_available: true,
    lat: 17.629,
    lon: 78.4813,
  },
  {
    id: "partner-deccan",
    name: "Deccan Vermicompost (standby)",
    kind: "compost",
    accepted_flower_types: [],
    accepted_conditions: ["wilting", "damaged"],
    capacity_kg: 80,
    processing_cost_per_kg: 0.7,
    location: "Shamshabad",
    service_area: "South Hyderabad",
    is_available: false,
    lat: 17.2403,
    lon: 78.4294,
  },
];

const seedPlanId = "plan-2026-12-14";

const collections: Collection[] = [
  {
    id: "col-ki-fresh",
    plan_id: seedPlanId,
    batch_id: "ki-fresh",
    event_id: "evt-kumar-iyer",
    partner_id: "partner-rebloom",
    allocated_kg: 30,
    status: "processed",
    pickup_at: "2026-12-14T08:00:00+05:30",
    collector: "Telangana Green Logistics",
    collected_kg: 29.5,
    received_kg: 29.5,
    processed_kg: 28,
    output: "Petal garlands and potpourri",
    history: [
      { status: "awaiting_partner", at: "2026-12-14T01:00:00+05:30" },
      { status: "accepted", at: "2026-12-14T02:10:00+05:30" },
      { status: "scheduled", at: "2026-12-14T02:30:00+05:30" },
      { status: "collected", at: "2026-12-14T08:40:00+05:30", note: "29.5 kg weighed at pickup" },
      { status: "received", at: "2026-12-14T10:05:00+05:30", note: "29.5 kg at intake" },
      { status: "processed", at: "2026-12-15T17:00:00+05:30", note: "28 kg processed, 1.5 kg rejected as contaminated" },
    ],
  },
  {
    id: "col-ki-wilt",
    plan_id: seedPlanId,
    batch_id: "ki-wilt",
    event_id: "evt-kumar-iyer",
    partner_id: "partner-greenearth",
    allocated_kg: 55,
    status: "processed",
    pickup_at: "2026-12-14T09:00:00+05:30",
    collector: "Telangana Green Logistics",
    collected_kg: 55,
    received_kg: 54,
    processed_kg: 54,
    output: "Compost",
    history: [
      { status: "awaiting_partner", at: "2026-12-14T01:00:00+05:30" },
      { status: "accepted", at: "2026-12-14T03:00:00+05:30" },
      { status: "scheduled", at: "2026-12-14T03:15:00+05:30" },
      { status: "collected", at: "2026-12-14T09:30:00+05:30", note: "55 kg weighed at pickup" },
      { status: "received", at: "2026-12-14T11:20:00+05:30", note: "54 kg at intake" },
      { status: "processed", at: "2026-12-16T12:00:00+05:30", note: "54 kg into compost windrows" },
    ],
  },
];

/** Costs for last week's plan, computed with the same placeholder transport formula. */
function seedPlanResult() {
  const venue = venues.find((v) => v.id === "venue-gachibowli")!;
  const edge = (batch_id: string, facility_id: string, kg: number) => {
    const p = partners.find((x) => x.id === facility_id)!;
    return {
      batch_id,
      facility_id,
      quantity_kg: kg,
      transport_cost: Math.round(transportCostPerKg(venue, p) * kg * 100) / 100,
      processing_cost: Math.round(p.processing_cost_per_kg * kg * 100) / 100,
    };
  };
  const allocations = [edge("ki-fresh", "partner-rebloom", 30), edge("ki-wilt", "partner-greenearth", 55)];
  return {
    allocations,
    unallocated_batches: [],
    total_cost: allocations.reduce((s, a) => s + a.transport_cost + a.processing_cost, 0),
    solver_status: "optimal" as const,
  };
}

export function createSeed(): AppState {
  return {
    version: STATE_VERSION,
    role: "admin",
    venues,
    events,
    batches,
    partners,
    plans: [
      {
        id: seedPlanId,
        created_at: "2026-12-14T01:00:00+05:30",
        sent: true,
        pool: { "ki-fresh": 30, "ki-wilt": 55 },
        capacity: { "partner-rebloom": 100, "partner-sugandh": 250, "partner-greenearth": 200, "partner-deccan": 0 },
        result: seedPlanResult(),
      },
    ],
    collections,
    rejected_pairs: [],
  };
}
