// App-level entities from the project context (section 10). Engine contracts live in types.ts.

import type { AllocationResult, Condition, RecoveryFacility, WasteBatch } from "./types";

export type Role = "organizer" | "recycler" | "collector" | "admin";

export type EventType = "wedding" | "reception" | "engagement" | "festival" | "corporate";
export type DecorationLevel = "simple" | "standard" | "grand";

export interface FlowerLine {
  flower_type: string;
  quantity_kg: number;
}

export interface Forecast {
  kg: number;
  method: "inventory" | "reference";
  assumptions: string[];
}

export interface BloomEvent {
  id: string;
  name: string;
  type: EventType;
  venue_id: string;
  date: string; // ISO datetime of the event
  guest_count: number;
  decoration: DecorationLevel;
  flowers: FlowerLine[]; // purchased decoration flowers, may be empty
  forecast: Forecast;
  status: "upcoming" | "completed";
  created_at: string;
}

/** A declared batch is an engine WasteBatch tied to the event it came from. */
export interface DeclaredBatch extends WasteBatch {
  event_id: string;
  declared_at: string;
  notes?: string;
}

export type PartnerKind = "reuse" | "upcycle" | "compost";

export interface Partner extends RecoveryFacility {
  kind: PartnerKind;
  service_area: string;
  lat: number;
  lon: number;
}

export interface Venue {
  id: string;
  name: string;
  area: string;
  lat: number;
  lon: number;
}

export type CollectionStatus =
  | "awaiting_partner"
  | "rejected"
  | "accepted"
  | "scheduled"
  | "collected"
  | "received"
  | "processed";

export interface CollectionEvent {
  status: CollectionStatus;
  at: string;
  note?: string;
}

/** One planned movement of material: part of a batch going to one partner. */
export interface Collection {
  id: string;
  plan_id: string;
  batch_id: string;
  event_id: string;
  partner_id: string;
  allocated_kg: number;
  status: CollectionStatus;
  pickup_at?: string;
  collector?: string;
  collected_kg?: number;
  received_kg?: number;
  processed_kg?: number;
  output?: string;
  history: CollectionEvent[];
}

export interface RecoveryPlan {
  id: string;
  created_at: string;
  result: AllocationResult;
  /** kg per batch that was offered to the optimizer in this run */
  pool: Record<string, number>;
  /** free kg per partner (0 = unavailable) when the plan ran */
  capacity: Record<string, number>;
  sent: boolean;
}

export interface AppState {
  version: number;
  role: Role;
  venues: Venue[];
  events: BloomEvent[];
  batches: DeclaredBatch[];
  partners: Partner[];
  plans: RecoveryPlan[];
  collections: Collection[];
  /** (batch_id|partner_id) pairs a partner has rejected; excluded from later plans */
  rejected_pairs: string[];
}

export const CONDITIONS: Condition[] = ["fresh", "wilting", "dried", "damaged"];
