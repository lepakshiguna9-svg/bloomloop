"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Plus, X } from "lucide-react";
import type { DecorationLevel, EventType, FlowerLine } from "@/lib/domain";
import { DEMO_NOW } from "@/lib/demo/seed";
import { forecastWaste } from "@/lib/forecast";
import {
  capitalize,
  decorationLabel,
  eventTypeLabel,
  FLOWER_TYPES,
  formatKg,
  fromLocalInput,
  toLocalInput,
} from "@/lib/format";
import { createEvent, useAppState } from "@/lib/store";
import { Button, Field, InlineError, PageHeader, Panel, inputStyles } from "@/components/ui";

const TYPES = Object.keys(eventTypeLabel) as EventType[];
const DECORATIONS = Object.keys(decorationLabel) as DecorationLevel[];

export function NewEventView() {
  const s = useAppState();
  const router = useRouter();
  const [name, setName] = useState("");
  const [type, setType] = useState<EventType>("wedding");
  const [venueId, setVenueId] = useState(s.venues[0]?.id ?? "");
  const [date, setDate] = useState(toLocalInput(new Date(Date.parse(DEMO_NOW) + 7 * 86_400_000).toISOString()).slice(0, 11) + "19:00");
  const [guests, setGuests] = useState("400");
  const [decoration, setDecoration] = useState<DecorationLevel>("standard");
  const [flowers, setFlowers] = useState<FlowerLine[]>([]);
  const [error, setError] = useState<string | null>(null);

  const guestCount = Number(guests);
  const forecast = forecastWaste({
    type,
    decoration,
    guest_count: Number.isFinite(guestCount) && guestCount > 0 ? guestCount : 0,
    flowers,
  });

  const setLine = (i: number, patch: Partial<FlowerLine>) =>
    setFlowers((rows) => rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  function submit(e: FormEvent) {
    e.preventDefault();
    const r = createEvent({
      name,
      type,
      venue_id: venueId,
      date: fromLocalInput(date),
      guest_count: guestCount,
      decoration,
      flowers,
    });
    if (!r.ok) {
      setError(r.error);
      return;
    }
    router.push(`/events/${r.value}`);
  }

  return (
    <>
      <PageHeader
        title="Register an event"
        description="Forecasting before the day lets partners reserve capacity early."
      />

      <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-8 lg:grid-cols-5">
        <div className="space-y-5 lg:col-span-3">
          <Field label="Event name" htmlFor="name">
            <input
              id="name"
              className={inputStyles}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Wedding D: Gupta and Khan"
              required
              autoComplete="off"
            />
          </Field>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field label="Type" htmlFor="type">
              <select id="type" className={inputStyles} value={type} onChange={(e) => setType(e.target.value as EventType)}>
                {TYPES.map((t) => (
                  <option key={t} value={t}>
                    {eventTypeLabel[t]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Venue" htmlFor="venue">
              <select id="venue" className={inputStyles} value={venueId} onChange={(e) => setVenueId(e.target.value)}>
                {s.venues.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}, {v.area}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Date and time (IST)" htmlFor="date">
              <input id="date" type="datetime-local" className={inputStyles} value={date} onChange={(e) => setDate(e.target.value)} required />
            </Field>
            <Field label="Guest count" htmlFor="guests">
              <input
                id="guests"
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                className={`${inputStyles} tabular-nums`}
                value={guests}
                onChange={(e) => setGuests(e.target.value)}
                required
              />
            </Field>
          </div>

          <fieldset>
            <legend className="mb-1 text-sm font-medium text-stone-800">Decoration</legend>
            <div className="flex flex-wrap gap-2">
              {DECORATIONS.map((d) => (
                <label
                  key={d}
                  className="flex cursor-pointer items-center gap-2 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm has-checked:border-forest has-checked:bg-forest/5"
                >
                  <input
                    type="radio"
                    name="decoration"
                    value={d}
                    checked={decoration === d}
                    onChange={() => setDecoration(d)}
                    className="accent-forest"
                  />
                  {decorationLabel[d]}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-medium text-stone-800">Decoration flowers (optional)</legend>
            <p className="mb-2 text-xs text-stone-600">Ordered quantities give a tighter forecast than guest count alone.</p>
            <ul className="space-y-2">
              {flowers.map((f, i) => (
                <li key={i} className="flex gap-2">
                  <label className="sr-only" htmlFor={`flower-${i}`}>
                    Flower {i + 1}
                  </label>
                  <select
                    id={`flower-${i}`}
                    className={inputStyles}
                    value={f.flower_type}
                    onChange={(e) => setLine(i, { flower_type: e.target.value })}
                  >
                    {FLOWER_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {capitalize(t)}
                      </option>
                    ))}
                  </select>
                  <label className="sr-only" htmlFor={`kg-${i}`}>
                    Kilograms of flower {i + 1}
                  </label>
                  <input
                    id={`kg-${i}`}
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="any"
                    className={`${inputStyles} w-32 tabular-nums`}
                    value={f.quantity_kg || ""}
                    placeholder="kg"
                    onChange={(e) => setLine(i, { quantity_kg: Number(e.target.value) })}
                  />
                  <Button
                    variant="quiet"
                    aria-label={`Remove flower ${i + 1}`}
                    onClick={() => setFlowers((rows) => rows.filter((_, j) => j !== i))}
                  >
                    <X className="size-4" aria-hidden />
                  </Button>
                </li>
              ))}
            </ul>
            <Button
              variant="secondary"
              className="mt-2"
              onClick={() => setFlowers((rows) => [...rows, { flower_type: "marigold", quantity_kg: 0 }])}
            >
              <Plus className="size-4" aria-hidden />
              Add flower
            </Button>
          </fieldset>

          <div className="space-y-2 border-t border-stone-200 pt-5">
            <InlineError message={error} />
            <Button type="submit">Register event</Button>
          </div>
        </div>

        <aside className="lg:col-span-2" aria-live="polite">
          <Panel className="lg:sticky lg:top-8">
            <p className="text-xs font-medium text-stone-600">BloomForecast estimate</p>
            <p className="mt-1 text-4xl font-semibold tabular-nums text-forest">{formatKg(forecast.kg)}</p>
            <p className="mt-1 text-xs text-stone-600">
              {forecast.method === "inventory" ? "From the flower inventory" : "From the reference ceremony"}. Rule-based, not a
              trained model.
            </p>
            <ul className="mt-4 space-y-2 border-t border-stone-100 pt-4 text-sm text-pretty text-stone-700">
              {forecast.assumptions.map((a) => (
                <li key={a} className="flex gap-2">
                  <span aria-hidden className="mt-2 size-1 shrink-0 rounded-full bg-sage" />
                  {a}
                </li>
              ))}
            </ul>
          </Panel>
        </aside>
      </form>
    </>
  );
}
