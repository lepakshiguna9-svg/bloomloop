"use client";

import Link from "next/link";
import type { Collection } from "@/lib/domain";
import { formatDate, formatKg } from "@/lib/format";
import { batchesOf, traceEvent, venueOf, type Trace } from "@/lib/selectors";
import { useAppState } from "@/lib/store";
import { PipelineStrip } from "@/components/pipeline-strip";
import { EmptyState, PageHeader, SyntheticNotice } from "@/components/ui";

const r3 = (n: number) => Math.round(n * 1000) / 1000;

/**
 * Plain-language gaps, so losses are visible instead of hidden. Each loss is measured
 * only on collections that have completed both steps being compared.
 */
function gaps(t: Trace, cs: Collection[]): string[] {
  const out: string[] = [];
  const loss = (from: (c: Collection) => number | undefined, to: (c: Collection) => number | undefined) =>
    r3(cs.reduce((s, c) => (from(c) !== undefined && to(c) !== undefined ? s + from(c)! - to(c)! : s), 0));

  const unallocated = r3(t.declared - t.allocated);
  if (unallocated > 0) out.push(`${formatKg(unallocated)} declared but not yet allocated`);
  const atPickup = loss((c) => c.allocated_kg, (c) => c.collected_kg);
  if (atPickup > 0) out.push(`${formatKg(atPickup)} less collected than allocated`);
  const inTransit = loss((c) => c.collected_kg, (c) => c.received_kg);
  if (inTransit > 0) out.push(`${formatKg(inTransit)} lost between pickup and intake`);
  const atIntake = loss((c) => c.received_kg, (c) => c.processed_kg);
  if (atIntake > 0) out.push(`${formatKg(atIntake)} received but rejected at processing`);
  return out;
}

export function TrackingView() {
  const s = useAppState();
  const events = s.events
    .filter((e) => batchesOf(s, e.id).length > 0)
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date));

  return (
    <>
      <PageHeader
        title="Recovery tracking"
        description="Follow each event's flowers from forecast to verified processing. Planned and recorded quantities are kept apart."
      />
      <SyntheticNotice />

      {events.length === 0 ? (
        <EmptyState
          title="Nothing to track yet"
          description="Tracking starts when an organizer declares the actual waste after an event."
          action={
            <Link href="/events" className="text-sm font-medium text-forest underline underline-offset-4">
              Go to events
            </Link>
          }
        />
      ) : (
        <ul className="space-y-8">
          {events.map((e) => {
            const t = traceEvent(s, e);
            const v = venueOf(s, e);
            const notes = gaps(t, s.collections.filter((c) => c.event_id === e.id && c.status !== "rejected"));
            return (
              <li key={e.id}>
                <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-base font-semibold">
                    <Link href={`/events/${e.id}`} className="inline-block py-1 underline-offset-4 hover:underline">
                      {e.name}
                    </Link>
                  </h2>
                  <p className="text-xs text-stone-600">
                    {formatDate(e.date)} · {v?.name}, {v?.area}
                  </p>
                </div>
                <PipelineStrip trace={t} compact />
                {notes.length > 0 && <p className="mt-2 text-xs text-pretty text-amber-800">{notes.join(" · ")}</p>}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
