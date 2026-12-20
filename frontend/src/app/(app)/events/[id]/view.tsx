"use client";

import Link from "next/link";
import { use, useState, type FormEvent } from "react";
import { Plus, X } from "lucide-react";
import type { DeclaredBatch } from "@/lib/domain";
import { CONDITIONS } from "@/lib/domain";
import {
  capitalize,
  conditionLabel,
  decorationLabel,
  eventTypeLabel,
  FLOWER_TYPES,
  formatDate,
  formatDateTime,
  formatKg,
  fromLocalInput,
  toLocalInput,
} from "@/lib/format";
import { batchesOf, eventById, remainingKg, traceBatch, traceEvent, venueOf } from "@/lib/selectors";
import { declareWaste, markCompleted, useAppState, type DeclarationLine } from "@/lib/store";
import type { Condition } from "@/lib/types";
import { PipelineStrip } from "@/components/pipeline-strip";
import { CollectionHistory } from "@/components/collection-history";
import {
  Button,
  ButtonLink,
  ConditionBadge,
  EmptyState,
  InlineError,
  PageHeader,
  Panel,
  Pill,
  Section,
  TableWrap,
  inputStyles,
  td,
  th,
} from "@/components/ui";

interface Line {
  flower_types: string[];
  condition: Condition;
  quantity: string;
  until: string;
  notes: string;
}

function blankLine(eventDate: string): Line {
  return {
    flower_types: [],
    condition: "wilting",
    quantity: "",
    until: toLocalInput(new Date(Date.parse(eventDate) + 36 * 3_600_000).toISOString()),
    notes: "",
  };
}

function DeclarationForm({ eventId, eventDate }: { eventId: string; eventDate: string }) {
  const [lines, setLines] = useState<Line[]>([blankLine(eventDate)]);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const set = (i: number, patch: Partial<Line>) => setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const toggleType = (i: number, t: string) =>
    set(i, {
      flower_types: lines[i].flower_types.includes(t)
        ? lines[i].flower_types.filter((x) => x !== t)
        : [...lines[i].flower_types, t],
    });

  function submit(e: FormEvent) {
    e.preventDefault();
    setDone(null);
    const payload: DeclarationLine[] = lines.map((l) => ({
      flower_types: l.flower_types,
      condition: l.condition,
      quantity_kg: Number(l.quantity),
      available_until: fromLocalInput(l.until),
      notes: l.notes,
    }));
    const r = declareWaste(eventId, payload);
    if (!r.ok) {
      setError(r.error);
      return;
    }
    setError(null);
    setDone(`${r.value} batch${r.value === 1 ? "" : "es"} declared. They are now waiting for the recovery planner.`);
    setLines([blankLine(eventDate)]);
  }

  return (
    <form onSubmit={submit} noValidate>
      <ol className="space-y-4">
        {lines.map((l, i) => (
          <li key={i}>
            <Panel>
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm font-medium">Batch {i + 1}</p>
                {lines.length > 1 && (
                  <Button variant="quiet" aria-label={`Remove batch ${i + 1}`} onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))}>
                    <X className="size-4" aria-hidden />
                  </Button>
                )}
              </div>

              <fieldset>
                <legend className="mb-1 text-sm text-stone-700">Flower types</legend>
                <div className="flex flex-wrap gap-1.5">
                  {FLOWER_TYPES.map((t) => (
                    <label
                      key={t}
                      className="cursor-pointer rounded-md border border-stone-300 px-2 py-1 text-xs has-checked:border-forest has-checked:bg-forest has-checked:text-ivory"
                    >
                      <input type="checkbox" className="sr-only" checked={l.flower_types.includes(t)} onChange={() => toggleType(i, t)} />
                      {capitalize(t)}
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor={`cond-${i}`} className="mb-1 block text-sm text-stone-700">
                    Condition
                  </label>
                  <select id={`cond-${i}`} className={inputStyles} value={l.condition} onChange={(e) => set(i, { condition: e.target.value as Condition })}>
                    {CONDITIONS.map((c) => (
                      <option key={c} value={c}>
                        {conditionLabel[c]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor={`qty-${i}`} className="mb-1 block text-sm text-stone-700">
                    Weight (kg)
                  </label>
                  <input
                    id={`qty-${i}`}
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="any"
                    className={`${inputStyles} tabular-nums`}
                    value={l.quantity}
                    onChange={(e) => set(i, { quantity: e.target.value })}
                  />
                </div>
                <div>
                  <label htmlFor={`until-${i}`} className="mb-1 block text-sm text-stone-700">
                    Collect by (IST)
                  </label>
                  <input id={`until-${i}`} type="datetime-local" className={inputStyles} value={l.until} onChange={(e) => set(i, { until: e.target.value })} />
                </div>
              </div>
              <div className="mt-3">
                <label htmlFor={`notes-${i}`} className="mb-1 block text-sm text-stone-700">
                  Notes, such as plastic or wire mixed in (optional)
                </label>
                <input id={`notes-${i}`} className={inputStyles} value={l.notes} onChange={(e) => set(i, { notes: e.target.value })} />
              </div>
            </Panel>
          </li>
        ))}
      </ol>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button variant="secondary" onClick={() => setLines((ls) => [...ls, blankLine(eventDate)])}>
          <Plus className="size-4" aria-hidden />
          Add batch
        </Button>
        <Button type="submit">Declare waste</Button>
      </div>
      <div className="mt-2">
        <InlineError message={error} />
        {done && (
          <p role="status" className="text-sm text-forest">
            {done}{" "}
            <Link href="/planner" className="font-medium underline underline-offset-4">
              Open the planner
            </Link>
          </p>
        )}
      </div>
    </form>
  );
}

function BatchTable({ batches }: { batches: DeclaredBatch[] }) {
  const s = useAppState();
  return (
    <TableWrap caption="Declared batches for this event" minWidth={760}>
      <thead>
        <tr>
          <th className={th}>Flowers</th>
          <th className={th}>Condition</th>
          <th className={`${th} text-right`}>Declared</th>
          <th className={`${th} text-right`}>Allocated</th>
          <th className={`${th} text-right`}>Processed</th>
          <th className={th}>Collect by</th>
        </tr>
      </thead>
      <tbody>
        {batches.map((b) => {
          const t = traceBatch(s, b);
          const left = remainingKg(s, b);
          return (
            <tr key={b.id}>
              <td className={td}>
                <div className="flex flex-wrap gap-1">
                  {b.flower_types.map((f) => (
                    <Pill key={f}>{capitalize(f)}</Pill>
                  ))}
                </div>
                {b.notes && <p className="mt-1 text-xs text-stone-600">{b.notes}</p>}
              </td>
              <td className={td}>
                <ConditionBadge condition={b.condition} />
              </td>
              <td className={`${td} text-right tabular-nums`}>{formatKg(t.declared)}</td>
              <td className={`${td} text-right tabular-nums`}>
                {formatKg(t.allocated)}
                {left > 0 && <p className="text-xs text-amber-700">{formatKg(left)} unplanned</p>}
              </td>
              <td className={`${td} text-right tabular-nums`}>{formatKg(t.processed)}</td>
              <td className={`${td} whitespace-nowrap tabular-nums`}>{formatDateTime(b.available_until)}</td>
            </tr>
          );
        })}
      </tbody>
    </TableWrap>
  );
}

export function EventDetailView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const s = useAppState();
  const event = eventById(s, id);

  if (!event) {
    return (
      <EmptyState
        title="Event not found"
        description="It may have been created in another browser. Demo data is saved per browser."
        action={<ButtonLink href="/events">Back to events</ButtonLink>}
      />
    );
  }

  const venue = venueOf(s, event);
  const batches = batchesOf(s, event.id);
  const collections = s.collections.filter((c) => c.event_id === event.id);
  const canEdit = s.role === "organizer" || s.role === "admin";

  return (
    <>
      <PageHeader
        title={event.name}
        description={`${eventTypeLabel[event.type]} · ${formatDate(event.date)} · ${venue?.name}, ${venue?.area} · ${event.guest_count} guests · ${decorationLabel[event.decoration]} decoration`}
      >
        <ButtonLink href="/events" variant="secondary">
          All events
        </ButtonLink>
      </PageHeader>

      <Section title="Recovery trace" description="Each quantity is recorded separately. Planned amounts never count as recycled.">
        <PipelineStrip trace={traceEvent(s, event)} />
      </Section>

      <Section title="Forecast" description="Rule-based estimate made when the event was registered.">
        <Panel>
          <p className="text-3xl font-semibold tabular-nums text-forest">{formatKg(event.forecast.kg)}</p>
          <ul className="mt-3 space-y-1.5 text-sm text-pretty text-stone-700">
            {event.forecast.assumptions.map((a) => (
              <li key={a} className="flex gap-2">
                <span aria-hidden className="mt-2 size-1 shrink-0 rounded-full bg-sage" />
                {a}
              </li>
            ))}
          </ul>
        </Panel>
      </Section>

      <Section title="Declared waste">
        {event.status === "upcoming" ? (
          <EmptyState
            title="The event has not happened yet"
            description="After the event, mark it completed to declare the actual floral waste."
            action={
              canEdit ? <Button onClick={() => markCompleted(event.id)}>Mark event as completed</Button> : undefined
            }
          />
        ) : (
          <div className="space-y-6">
            {batches.length > 0 ? (
              <BatchTable batches={batches} />
            ) : (
              <p className="text-sm text-amber-800">No waste declared yet. Declare it below so it can be planned.</p>
            )}
            {canEdit && (
              <div>
                <h3 className="mb-3 text-sm font-semibold">
                  {batches.length > 0 ? "Declare more waste" : "Declare actual waste"}
                </h3>
                <DeclarationForm eventId={event.id} eventDate={event.date} />
              </div>
            )}
          </div>
        )}
      </Section>

      {collections.length > 0 && (
        <Section title="Collection history">
          <CollectionHistory collections={collections} />
        </Section>
      )}
    </>
  );
}
