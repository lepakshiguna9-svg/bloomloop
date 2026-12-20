"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, Field, InlineError, PageHeader, Panel, inputStyles } from "@/components/ui";
import { api, errorText, type S } from "@/lib/live/api";
import { AREAS, areaById, cap } from "@/lib/live/places";
import type { Ev } from "@/lib/live/types";

const ITEMS = ["garlands", "centerpieces", "stage_backdrops", "mandaps", "car_decorations", "bouquets"] as const;
const LEVELS = ["light", "medium", "heavy"] as const;

export function NewEventView() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [venue, setVenue] = useState("");
  const [area, setArea] = useState(AREAS[0].id);
  const [date, setDate] = useState("");
  const [guests, setGuests] = useState("300");
  const [level, setLevel] = useState<(typeof LEVELS)[number]>("medium");
  const [items, setItems] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(ev: FormEvent) {
    ev.preventDefault();
    setBusy(true);
    setError(null);
    const a = areaById(area);
    const itemCounts = Object.fromEntries(Object.entries(items).filter(([, v]) => Number(v) > 0).map(([k, v]) => [k, Math.round(Number(v))]));
    const body = {
      name: name.trim(),
      venue: venue.trim(),
      address: a.name,
      location: { lat: a.lat, lon: a.lon },
      date,
      guest_count: Math.round(Number(guests)),
      decor: { level, items: itemCounts },
    } as S["EventCreate"];
    try {
      const created = await api.post<Ev>("/v1/events", body);
      router.push(`/live/events/${created.event_id}`);
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Register event" description="The forecast is calculated from guest count and decor. You will see it right after saving." />
      <form onSubmit={submit} className="max-w-2xl space-y-8">
        <Panel className="space-y-4">
          <Field label="Event name" htmlFor="name">
            <input id="name" required maxLength={160} value={name} onChange={(e) => setName(e.target.value)} className={inputStyles} />
          </Field>
          <Field label="Venue" htmlFor="venue">
            <input id="venue" required maxLength={160} value={venue} onChange={(e) => setVenue(e.target.value)} className={inputStyles} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Area" htmlFor="area" hint="Used to find partners nearby. Approximate area centre.">
              <select id="area" value={area} onChange={(e) => setArea(e.target.value)} className={inputStyles} aria-describedby="area-hint">
                {AREAS.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Date" htmlFor="date">
              <input id="date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={inputStyles} />
            </Field>
          </div>
          <Field label="Guests" htmlFor="guests">
            <input id="guests" type="number" min={1} max={20000} required value={guests} onChange={(e) => setGuests(e.target.value)} className={inputStyles} inputMode="numeric" />
          </Field>
        </Panel>

        <Panel className="space-y-4">
          <Field label="Decor level" htmlFor="level">
            <select id="level" value={level} onChange={(e) => setLevel(e.target.value as (typeof LEVELS)[number])} className={inputStyles}>
              {LEVELS.map((l) => (
                <option key={l} value={l}>{cap(l)}</option>
              ))}
            </select>
          </Field>
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-stone-800">Decor items (optional)</legend>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {ITEMS.map((k) => (
                <Field key={k} label={cap(k)} htmlFor={`item-${k}`}>
                  <input
                    id={`item-${k}`}
                    type="number"
                    min={0}
                    max={1000}
                    inputMode="numeric"
                    value={items[k] ?? ""}
                    onChange={(e) => setItems((p) => ({ ...p, [k]: e.target.value }))}
                    className={inputStyles}
                  />
                </Field>
              ))}
            </div>
          </fieldset>
        </Panel>

        <InlineError message={error} />
        <Button type="submit" disabled={busy || !name.trim() || !venue.trim() || !date}>
          {busy ? "Saving" : "Save and see forecast"}
        </Button>
      </form>
    </>
  );
}
