import type { S } from "./api";

export type Ev = S["EventOut"];
export type Batch = S["BatchOut"];
export type Collection = S["CollectionOut"];
export type Partner = S["PartnerOut"];
export type Collector = S["CollectorOut"];
export type Recovery = S["RecoveryOut"];

/** GET /v1/analytics/summary (the API does not publish a schema for it). */
export interface Summary {
  scope: "global" | "my_events" | "my_partners" | "my_collections";
  events: number;
  estimated_waste_kg: number;
  declared_kg: number;
  allocated_kg: number;
  collected_kg: number;
  received_kg: number;
  processed_kg: number;
  verified_kg: number;
  recovery_rate_pct: number;
  forecast_accuracy_pct: number | null;
  by_output_type: Record<string, number>;
  by_partner_type: Record<string, number>;
  collections_by_status: Record<string, number>;
  partner_utilization: { partner_id: string; name: string | null; received_kg: number; capacity_kg: number | null }[];
  co2e_avoided_kg: number | null;
  co2e_note: string | null;
}

export const collectionStatusLabel: Record<Collection["status"], string> = {
  pending_assignment: "Waiting for a collector",
  scheduled: "Pickup scheduled",
  collected: "Collected",
  delivered: "Received by partner",
  processed: "Processed",
  cancelled: "Cancelled",
};

export const batchStatusLabel: Record<Batch["status"], string> = {
  declared: "Declared",
  partially_allocated: "Partly planned",
  allocated: "Planned",
  collected: "Collected",
  processed: "Processed",
  expired: "Expired",
  cancelled: "Cancelled",
};

export function kg(n: number | null | undefined): string {
  return `${(n ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 1 })} kg`;
}

export function when(iso: string | null | undefined): string {
  if (!iso) return "Not set";
  return new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

export function day(iso: string): string {
  return new Date(iso.length === 10 ? `${iso}T00:00:00` : iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}
