import type { Condition, UnallocatedReason } from "./types";

export const formatKg = (n: number) =>
  `${n.toLocaleString("en-US", { maximumFractionDigits: 1 })} kg`;

export const formatCost = (n: number) =>
  n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const formatPercent = (n: number) =>
  `${n.toLocaleString("en-US", { maximumFractionDigits: 1 })}%`;

export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function hoursBetween(fromIso: string, toIso: string): number {
  return Math.round((Date.parse(toIso) - Date.parse(fromIso)) / 3_600_000);
}

export const conditionLabel: Record<Condition, string> = {
  fresh: "Fresh",
  wilting: "Wilting",
  dried: "Dried",
  damaged: "Damaged",
};

export const reasonLabel: Record<UnallocatedReason, string> = {
  no_compatible_facility: "No facility accepts this flower type and condition",
  capacity_exceeded: "All compatible facilities were full",
  past_deadline: "Batch expired before the planning run",
  no_transport_cost: "No transport cost available for this batch",
};
