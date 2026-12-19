"use client";

import { formatKg, formatPercent, kindLabel, pct } from "@/lib/format";
import { partnerHeldKg, planningPool, runGreedy, runOptimization, traceAll } from "@/lib/selectors";
import { useAppState } from "@/lib/store";
import { CapacityBar, Figure, PageHeader, Panel, Section, SyntheticNotice, TableWrap, td, th } from "@/components/ui";
import { EventStagesChart } from "@/components/event-stages-chart";

const kg = (rows: { quantity_kg: number }[]) => rows.reduce((s, r) => s + r.quantity_kg, 0);

export function ImpactView() {
  const s = useAppState();
  const t = traceAll(s);

  // Verified output grouped by what the material became.
  const outputs = new Map<string, { kind: string; kg: number }>();
  for (const c of s.collections) {
    if (c.status !== "processed" || !c.processed_kg) continue;
    const kind = s.partners.find((p) => p.id === c.partner_id)?.kind;
    const key = c.output ?? "Unspecified";
    outputs.set(key, { kind: kind ? kindLabel[kind] : "", kg: (outputs.get(key)?.kg ?? 0) + c.processed_kg });
  }

  const pool = planningPool(s);
  const optimal = pool.length > 0 ? runOptimization(s).result : null;
  const comparable = optimal !== null && kg(optimal.allocations) > 0;
  const greedy = pool.length > 0 ? runGreedy(s) : null;

  const perEvent = s.events
    .map((e) => {
      const cs = s.collections.filter((c) => c.event_id === e.id && c.status !== "rejected");
      return {
        name: e.name.replace(/:.*$/, ""),
        declared: s.batches.filter((b) => b.event_id === e.id).reduce((sum, b) => sum + b.quantity_kg, 0),
        allocated: cs.reduce((sum, c) => sum + c.allocated_kg, 0),
        processed: cs.reduce((sum, c) => sum + (c.processed_kg ?? 0), 0),
      };
    })
    .filter((e) => e.declared > 0);

  return (
    <>
      <PageHeader
        title="Impact"
        description="Projected outcomes come from plans. Verified outcomes come only from weights partners recorded at processing."
      />
      <SyntheticNotice>
        Synthetic demo data. These figures describe the demo scenario only and are not environmental impact claims.
      </SyntheticNotice>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Panel>
          <p className="text-xs font-medium text-stone-600">Projected</p>
          <dl className="mt-3 grid grid-cols-2 gap-6">
            <Figure label="Planned recovery" value={formatPercent(pct(t.allocated, t.declared))} note="Allocated ÷ declared" />
            <Figure label="Allocated" value={formatKg(t.allocated)} note={`of ${formatKg(t.declared)} declared`} />
            <Figure label="Not yet allocated" value={formatKg(Math.max(0, t.declared - t.allocated))} tone={t.declared - t.allocated > 0 ? "warn" : "default"} />
            <Figure label="Forecast for these events" value={formatKg(t.expected)} note="Before the events" />
          </dl>
        </Panel>
        <Panel className="border-forest/30 bg-forest/5">
          <p className="text-xs font-medium text-forest">Verified</p>
          <dl className="mt-3 grid grid-cols-2 gap-6">
            <Figure label="Verified recovery" value={formatPercent(pct(t.processed, t.declared))} note="Processed ÷ declared" tone="good" />
            <Figure label="Processed" value={formatKg(t.processed)} tone="good" />
            <Figure label="Collected" value={formatKg(t.collected)} />
            <Figure label="Received by partners" value={formatKg(t.received)} />
          </dl>
        </Panel>
      </div>

      {perEvent.length > 0 && (
        <Section title="By event">
          <Panel>
            <EventStagesChart data={perEvent} />
          </Panel>
        </Section>
      )}

      {comparable && optimal && greedy && (
        <Section
          title="Optimized compared with first-fit"
          description="On the waste currently waiting for a plan. First-fit sends each batch, in order, to its cheapest compatible partner."
        >
          <TableWrap caption="Optimized plan compared with first-fit assignment" minWidth={520}>
            <thead>
              <tr>
                <th className={th}>Method</th>
                <th className={`${th} text-right`}>Placed</th>
                <th className={`${th} text-right`}>Unplaced</th>
                <th className={`${th} text-right`}>Recovery</th>
              </tr>
            </thead>
            <tbody>
              {(
                [
                  ["First-fit", greedy],
                  ["BloomOptimize", optimal],
                ] as const
              ).map(([label, r]) => (
                <tr key={label}>
                  <td className={`${td} font-medium`}>{label}</td>
                  <td className={`${td} text-right tabular-nums`}>{formatKg(kg(r.allocations))}</td>
                  <td className={`${td} text-right tabular-nums`}>{formatKg(kg(r.unallocated_batches))}</td>
                  <td className={`${td} text-right tabular-nums`}>{formatPercent(pct(kg(r.allocations), kg(pool)))}</td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        </Section>
      )}

      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-2">
        <Section title="Partner capacity committed">
          <Panel className="space-y-4">
            {s.partners
              .filter((p) => p.is_available)
              .map((p) => (
                <CapacityBar key={p.id} used={partnerHeldKg(s, p.id)} capacity={p.capacity_kg} label={p.name} />
              ))}
          </Panel>
        </Section>

        <Section title="What the flowers became" description="Verified processing only." className="mt-0">
          {outputs.size === 0 ? (
            <p className="text-sm text-stone-600">No processing confirmed yet.</p>
          ) : (
            <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-white">
              {[...outputs.entries()].map(([name, o]) => (
                <li key={name} className="flex justify-between gap-3 px-4 py-3 text-sm">
                  <span>
                    {name}
                    <span className="text-xs text-stone-600"> · {o.kind}</span>
                  </span>
                  <span className="font-medium tabular-nums">{formatKg(o.kg)}</span>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </>
  );
}
