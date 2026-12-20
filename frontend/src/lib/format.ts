import type { CollectionStatus, DecorationLevel, EventType, PartnerKind, Role } from "./domain";
import type { Condition, UnallocatedReason } from "./types";

// Fixed locale and time zone so server and browser render identical text.
const TZ = "Asia/Kolkata";

export const formatKg = (n: number) => `${n.toLocaleString("en-IN", { maximumFractionDigits: 1 })} kg`;

/** Cost units are synthetic placeholders, so no currency symbol. */
export const formatCost = (n: number) =>
  n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const formatPercent = (n: number) => `${n.toLocaleString("en-IN", { maximumFractionDigits: 1 })}%`;

export const pct = (part: number, whole: number) => (whole > 0 ? (part / whole) * 100 : 0);

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { timeZone: TZ, day: "numeric", month: "short", year: "numeric" });

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", {
    timeZone: TZ,
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });

/** Value for <input type="datetime-local"> in IST. */
export function toLocalInput(iso: string) {
  const d = new Date(Date.parse(iso) + 330 * 60_000);
  return d.toISOString().slice(0, 16);
}

/** Parse an IST datetime-local value back to ISO. */
export const fromLocalInput = (v: string) => (v ? new Date(`${v}:00+05:30`).toISOString() : "");

export const hoursBetween = (fromIso: string, toIso: string) =>
  Math.round((Date.parse(toIso) - Date.parse(fromIso)) / 3_600_000);

export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const conditionLabel: Record<Condition, string> = {
  fresh: "Fresh",
  wilting: "Wilting",
  dried: "Dried",
  damaged: "Damaged",
};

export const reasonLabel: Record<UnallocatedReason, string> = {
  no_compatible_facility: "No partner accepts this flower type and condition",
  capacity_exceeded: "Every compatible partner is full",
  past_deadline: "Collect-by time passed before planning",
  no_transport_cost: "No transport cost available",
};

export const kindLabel: Record<PartnerKind, string> = {
  reuse: "Reuse",
  upcycle: "Upcycling",
  compost: "Composting",
};

export const eventTypeLabel: Record<EventType, string> = {
  wedding: "Wedding",
  reception: "Reception",
  engagement: "Engagement",
  festival: "Festival",
  corporate: "Corporate event",
};

export const decorationLabel: Record<DecorationLevel, string> = {
  simple: "Simple",
  standard: "Standard",
  grand: "Grand",
};

export const roleLabel: Record<Role, string> = {
  organizer: "Venue / event organizer",
  recycler: "Recovery partner",
  collector: "Collection partner",
  admin: "Administrator",
};

export const statusLabel: Record<CollectionStatus, string> = {
  awaiting_partner: "Awaiting partner",
  rejected: "Rejected",
  accepted: "Accepted",
  scheduled: "Pickup scheduled",
  collected: "Collected",
  received: "Received",
  processed: "Processed",
};

export const FLOWER_TYPES = [
  "rose",
  "marigold",
  "jasmine",
  "lily",
  "tuberose",
  "chrysanthemum",
  "carnation",
  "orchid",
];
