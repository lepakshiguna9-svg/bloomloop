"use client";
import Link from "next/link";
import { use, useState, type FormEvent } from "react";
import { Button, EmptyState, Field, Figure, InlineError, PageHeader, Panel, Section, TableWrap, inputStyles, td, th } from "@/components/ui";
import { api, errorText, type S } from "@/lib/live/api";
import { useApi } from "@/lib/live/hooks";
import { useLiveSession } from "@/lib/live/session";
import { CONDITIONS, FLOWERS, cap, toLocalInput } from "@/lib/live/places";
import { batchStatusLabel, collectionStatusLabel, day, kg, when, type Batch, type Collection, type Ev } from "@/lib/live/types";

/** Default pickup times, computed once when the form opens. */
function hoursFromNow(h: number) {
  return toLocalInput(new Date(Date.now() + h * 3600 * 1000));
}

function DeclareForm({ eventId, onDone }: { eventId: string; onDone: () => void }) {
  const [flowers, setFlowers] = useState<string[]>(["marigold"]);
  const [condition, setCondition] = useState<(typeof CONDITIONS)[number]>("fresh");
  const [qty, setQty] = useState("");
  const [from, setFrom] = useState(() => hoursFromNow(1));
  const [until, setUntil] = useState(() => hoursFromNow(18));
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(ev: FormEvent) {
    ev.preventDefault();
    setError(null);
    if (flowers.length === 0) return setError("Choose at least one flower type.");
    if (new Date(until) <= new Date(from)) return setError("The pickup window must end after it starts.");
    setBusy(true);
    const body: S["BatchCreate"] = {
      flower_types: flowers,
      condition,
      quantity_kg: Number(qty),
      available_from: new Date(from).toISOString(),
      available_until: new Date(until).toISOString(),
      ...(notes.trim() ? { notes: notes.trim() } : {}),
    };
    try {
      await api.post(`/v1/events/${eventId}/batches`, body);
      setQty("");
      setNotes("");
      onDone();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-stone-800">Flower types</legend>
        <div className="flex flex-wrap gap-2">
          {FLOWERS.map((f) => {
            const on = flowers.includes(f);
            return (
              <label
                key={f}
                className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-forest ${on ? "border-forest bg-forest text-ivory" : "border-forest/25 bg-white/80 text-forest"}`}
              >
                <input type="checkbox" className="sr-only" checked={on} onChange={() => setFlowers((p) => (on ? p.filter((x) => x !== f) : [...p, f]))} />
                {cap(f)}
              </label>
            );
          })}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Condition" htmlFor="cond">
          <select id="cond" value={condition} onChange={(e) => setCondition(e.target.value as (typeof CONDITIONS)[number])} className={inputStyles}>
            {CONDITIONS.map((c) => (
              <option key={c} value={c}>{cap(c)}</option>
            ))}
          </select>
        </Field>
        <Field label="Weight (kg)" htmlFor="qty">
          <input id="qty" type="number" min={0.1} step="0.1" required value={qty} onChange={(e) => setQty(e.target.value)} className={inputStyles} inputMode="decimal" />
        </Field>
        <Field label="Pickup window starts" htmlFor="from">
          <input id="from" type="datetime-local" required value={from} onChange={(e) => setFrom(e.target.value)} className={inputStyles} />
        </Field>
        <Field label="Pickup window ends" htmlFor="until">
          <input id="until" type="datetime-local" required value={until} onChange={(e) => setUntil(e.target.value)} className={inputStyles} />
        </Field>
      </div>
      <Field label="Notes (optional)" htmlFor="notes">
        <input id="notes" maxLength={300} value={notes} onChange={(e) => setNotes(e.target.value)} className={inputStyles} placeholder="Bagged near the service gate" />
      </Field>
      <InlineError message={error} />
      <Button type="submit" disabled={busy || !qty}>{busy ? "Saving" : "Declare waste"}</Button>
    </form>
  );
}

export function EventDetailView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user } = useLiveSession();
  const event = useApi<Ev>(`/v1/events/${id}`);
  const batches = useApi<Batch[]>(`/v1/events/${id}/batches`);
  const collections = useApi<Collection[]>("/v1/collections");
  const [cancelError, setCancelError] = useState<string | null>(null);
  const isOwner = user?.role === "organizer" || user?.role === "decorator";

  async function cancel(batchId: string) {
    setCancelError(null);
    try {
      await api.post(`/v1/batches/${batchId}/cancel`);
      void batches.reload();
      void event.reload();
    } catch (e) {
      setCancelError(errorText(e));
    }
  }

  if (event.error) {
    return (
      <>
        <PageHeader title="Event" />
        <InlineError message={event.error} />
        <Link href="/live/events" className="mt-4 inline-block text-sm font-semibold text-forest underline underline-offset-4">Back to events</Link>
      </>
    );
  }
  const e = event.data;
  if (!e) return <p className="text-sm text-olive-2" role="status">Loading</p>;
  const mine = (collections.data ?? []).filter((c) => c.event_id === id);

  return (
    <>
      <PageHeader title={e.name} description={`${e.venue}, ${day(e.date)}, ${e.guest_count} guests`} />
      <Section title="Forecast" description={`Method: ${e.forecast.method}. A projection, not a measurement.`}>
        <Panel>
          <dl className="grid grid-cols-2 gap-6 md:grid-cols-3">
            <Figure label="Expected waste" value={kg(e.estimated_waste_kg)} note={`Range ${kg(e.forecast.range_kg[0])} to ${kg(e.forecast.range_kg[1])}`} />
            <Figure label="Declared so far" value={e.actual_waste_kg ? kg(e.actual_waste_kg) : "None yet"} />
            <Figure label="Status" value={cap(e.status)} />
          </dl>
        </Panel>
      </Section>

      <Section title="Declared batches">
        <InlineError message={cancelError} />
        {batches.data && batches.data.length === 0 ? (
          <EmptyState title="Nothing declared yet" description="After the event, declare the waste that was actually left so it can be planned for recovery." />
        ) : (
          <TableWrap caption="Declared batches" minWidth={680}>
            <thead>
              <tr>
                <th className={th} scope="col">Flowers</th>
                <th className={th} scope="col">Condition</th>
                <th className={`${th} text-right`} scope="col">Weight</th>
                <th className={th} scope="col">Pickup window</th>
                <th className={th} scope="col">Status</th>
                <th className={th} scope="col"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {(batches.data ?? []).map((b) => (
                <tr key={b.batch_id}>
                  <td className={td}>{b.flower_types.map(cap).join(", ")}</td>
                  <td className={td}>{cap(b.condition)}</td>
                  <td className={`${td} text-right tabular-nums`}>{kg(b.quantity_kg)}</td>
                  <td className={`${td} text-xs`}>{when(b.available_from)} to {when(b.available_until)}</td>
                  <td className={td}>
                    {batchStatusLabel[b.status]}
                    {b.last_unallocated_reason && b.status === "declared" && <span className="block text-xs text-amber-800">{b.last_unallocated_reason}</span>}
                  </td>
                  <td className={td}>
                    {isOwner && b.status === "declared" && (
                      <Button variant="danger" onClick={() => void cancel(b.batch_id)}>Cancel</Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Section>

      {isOwner && (
        <Section title="Declare waste" description="Add one batch for each distinct lot: same flowers, same condition, same pickup window.">
          <Panel>
            <DeclareForm eventId={id} onDone={() => { void batches.reload(); void event.reload(); }} />
          </Panel>
        </Section>
      )}

      {mine.length > 0 && (
        <Section title="Where it is going">
          <TableWrap caption="Collections for this event" minWidth={640}>
            <thead>
              <tr>
                <th className={th} scope="col">Weight</th>
                <th className={th} scope="col">Status</th>
                <th className={th} scope="col">Pickup</th>
                <th className={`${th} text-right`} scope="col">Collected</th>
                <th className={`${th} text-right`} scope="col">Received</th>
              </tr>
            </thead>
            <tbody>
              {mine.map((c) => (
                <tr key={c.collection_id}>
                  <td className={`${td} tabular-nums`}>{kg(c.quantity_kg)}</td>
                  <td className={td}>{collectionStatusLabel[c.status]}</td>
                  <td className={`${td} text-xs`}>{c.pickup_time ? when(c.pickup_time) : `Window ${when(c.window_start)}`}</td>
                  <td className={`${td} text-right tabular-nums`}>{c.collected_kg != null ? kg(c.collected_kg) : "Not yet"}</td>
                  <td className={`${td} text-right tabular-nums`}>{c.received_kg != null ? kg(c.received_kg) : "Not yet"}</td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        </Section>
      )}
    </>
  );
}
