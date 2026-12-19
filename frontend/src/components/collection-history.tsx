"use client";

import type { Collection } from "@/lib/domain";
import { capitalize, formatDateTime, formatKg, statusLabel } from "@/lib/format";
import { batchById, partnerById } from "@/lib/selectors";
import { useAppState } from "@/lib/store";
import { CollectionStatusBadge } from "@/components/ui";

export function CollectionHistory({ collections }: { collections: Collection[] }) {
  const s = useAppState();
  return (
    <ul className="space-y-3">
      {collections.map((c) => {
        const b = batchById(s, c.batch_id);
        const p = partnerById(s, c.partner_id);
        return (
          <li key={c.id} className="rounded-xl border border-stone-200 bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-sm font-medium">
                  {formatKg(c.allocated_kg)} of {b?.flower_types.map(capitalize).join(", ")} to {p?.name}
                </p>
                {c.output && <p className="text-xs text-stone-600">Became: {c.output}</p>}
              </div>
              <CollectionStatusBadge status={c.status} />
            </div>
            <ol className="mt-3 space-y-1 border-l border-stone-200 pl-4">
              {c.history.map((h, i) => (
                <li key={i} className="relative text-xs text-stone-700">
                  <span aria-hidden className="absolute top-1.5 -left-[1.2rem] size-1.5 rounded-full bg-forest" />
                  <span className="font-medium">{statusLabel[h.status]}</span>
                  <span className="text-stone-500"> · {formatDateTime(h.at)}</span>
                  {h.note && <span> · {h.note}</span>}
                </li>
              ))}
            </ol>
          </li>
        );
      })}
    </ul>
  );
}
