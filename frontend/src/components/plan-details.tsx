"use client";

import type { AppState } from "@/lib/domain";
import { capitalize, formatCost, formatKg, reasonLabel } from "@/lib/format";
import { batchById, eventById, partnerById } from "@/lib/selectors";
import type { AllocationResult } from "@/lib/types";
import { FlowChart, type FlowLink } from "@/components/flow-chart";
import { ConditionBadge, TableWrap, td, th } from "@/components/ui";

/** Event to partner flows for the Sankey, with unplaced waste as its own destination. */
export function planFlows(s: AppState, result: AllocationResult, eventNameOf?: (batchId: string) => string): FlowLink[] {
  const name = eventNameOf ?? ((id: string) => eventById(s, batchById(s, id)?.event_id ?? "")?.name ?? "New event");
  const m = new Map<string, FlowLink>();
  const add = (from: string, to: string, kg: number) => {
    const k = `${from}|${to}`;
    const cur = m.get(k);
    m.set(k, { from, to, kg: (cur?.kg ?? 0) + kg });
  };
  for (const a of result.allocations) add(name(a.batch_id), partnerById(s, a.facility_id)?.name ?? a.facility_id, a.quantity_kg);
  for (const u of result.unallocated_batches) add(name(u.batch_id), "Unplaced", u.quantity_kg);
  return [...m.values()];
}

export function AllocationTable({ s, result, caption }: { s: AppState; result: AllocationResult; caption: string }) {
  return (
    <TableWrap caption={caption} minWidth={760}>
      <thead>
        <tr>
          <th className={th}>From</th>
          <th className={th}>Material</th>
          <th className={th}>To partner</th>
          <th className={`${th} text-right`}>Quantity</th>
          <th className={`${th} text-right`}>Est. cost</th>
        </tr>
      </thead>
      <tbody>
        {result.allocations.map((a) => {
          const b = batchById(s, a.batch_id);
          return (
            <tr key={`${a.batch_id}-${a.facility_id}`}>
              <td className={td}>{eventById(s, b?.event_id ?? "")?.name ?? a.batch_id}</td>
              <td className={td}>
                <span className="mr-2">{b?.flower_types.map(capitalize).join(", ")}</span>
                {b && <ConditionBadge condition={b.condition} />}
              </td>
              <td className={td}>{partnerById(s, a.facility_id)?.name}</td>
              <td className={`${td} text-right tabular-nums`}>{formatKg(a.quantity_kg)}</td>
              <td className={`${td} text-right tabular-nums`}>{formatCost(a.transport_cost + a.processing_cost)}</td>
            </tr>
          );
        })}
      </tbody>
    </TableWrap>
  );
}

export function UnplacedList({ s, result, nameOf }: { s: AppState; result: AllocationResult; nameOf?: (batchId: string) => string }) {
  if (result.unallocated_batches.length === 0) return null;
  return (
    <ul className="divide-y divide-amber-200 rounded-xl border border-amber-200 bg-amber-50">
      {result.unallocated_batches.map((u) => {
        const b = batchById(s, u.batch_id);
        const label = nameOf ? nameOf(u.batch_id) : eventById(s, b?.event_id ?? "")?.name ?? u.batch_id;
        return (
          <li key={`${u.batch_id}-${u.reason}`} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm text-amber-950">
            <span>
              <span className="font-medium">{formatKg(u.quantity_kg)}</span> from {label}
              {b && <span className="text-amber-900"> ({b.flower_types.map(capitalize).join(", ")}, {b.condition})</span>}
            </span>
            <span className="text-amber-900">{reasonLabel[u.reason]}</span>
          </li>
        );
      })}
    </ul>
  );
}

export { FlowChart };
