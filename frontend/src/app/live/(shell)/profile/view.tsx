"use client";
import { useState, type FormEvent } from "react";
import { Button, Field, Figure, InlineError, PageHeader, Panel, Section, inputStyles } from "@/components/ui";
import { api, errorText, type S } from "@/lib/live/api";
import { useApi } from "@/lib/live/hooks";
import { AREAS, areaById, areaNear } from "@/lib/live/places";
import { kg, type Collector } from "@/lib/live/types";

export function ProfileView() {
  const me = useApi<Collector>("/v1/collectors/me");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [area, setArea] = useState(AREAS[0].id);
  const [radius, setRadius] = useState("25");
  const [vehicle, setVehicle] = useState("200");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(ev: FormEvent) {
    ev.preventDefault();
    setBusy(true);
    setError(null);
    const a = areaById(area);
    const body: S["CollectorCreate"] = {
      name: name.trim(),
      ...(phone.trim() ? { phone: phone.trim() } : {}),
      base_location: { lat: a.lat, lon: a.lon },
      service_radius_km: Number(radius),
      vehicle_capacity_kg: Number(vehicle),
      is_available: true,
    };
    try {
      await api.post("/v1/collectors", body);
      void me.reload();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  async function toggle(c: Collector) {
    setError(null);
    try {
      await api.patch(`/v1/collectors/${c.collector_id}`, { is_available: !c.is_available });
      void me.reload();
    } catch (e) {
      setError(errorText(e));
    }
  }

  const missing = me.error !== null && !me.data;
  const c = me.data;

  return (
    <>
      <PageHeader title="Collector profile" description="Your vehicle and the area you cover. The coordinator verifies the profile before pickups are assigned to you." />
      {me.loading && !c && !missing && <p className="text-sm text-olive-2" role="status">Loading</p>}
      {c && (
        <Section title={c.name}>
          <Panel>
            <dl className="grid grid-cols-2 gap-6 md:grid-cols-4">
              <Figure label="Status" value={c.is_verified ? "Verified" : "Pending"} tone={c.is_verified ? "good" : "warn"} note={c.is_verified ? "You can claim pickups" : "Waiting for the coordinator"} />
              <Figure label="Vehicle" value={kg(c.vehicle_capacity_kg)} />
              <Figure label="Radius" value={`${c.service_radius_km} km`} note={`From ${areaNear(c.base_location.lat, c.base_location.lon)}`} />
              <Figure label="Active pickups" value={String(c.active_collections)} />
            </dl>
            <div className="mt-6 flex items-center gap-3">
              <Button variant="secondary" onClick={() => void toggle(c)}>{c.is_available ? "Pause new pickups" : "Resume pickups"}</Button>
              <InlineError message={error} />
            </div>
          </Panel>
        </Section>
      )}
      {missing && (
        <Section title="Create your profile">
          <Panel>
            <form onSubmit={submit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Business or vehicle name" htmlFor="c-name">
                  <input id="c-name" required maxLength={160} value={name} onChange={(e) => setName(e.target.value)} className={inputStyles} />
                </Field>
                <Field label="Phone (optional)" htmlFor="c-phone">
                  <input id="c-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputStyles} />
                </Field>
                <Field label="Base area" htmlFor="c-area">
                  <select id="c-area" value={area} onChange={(e) => setArea(e.target.value)} className={inputStyles}>
                    {AREAS.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </select>
                </Field>
                <Field label="Service radius (km)" htmlFor="c-radius">
                  <input id="c-radius" type="number" min={1} max={60} required value={radius} onChange={(e) => setRadius(e.target.value)} className={inputStyles} />
                </Field>
                <Field label="Vehicle capacity (kg)" htmlFor="c-vehicle">
                  <input id="c-vehicle" type="number" min={1} required value={vehicle} onChange={(e) => setVehicle(e.target.value)} className={inputStyles} />
                </Field>
              </div>
              <InlineError message={error} />
              <Button type="submit" disabled={busy || !name.trim()}>{busy ? "Saving" : "Create profile"}</Button>
            </form>
          </Panel>
        </Section>
      )}
    </>
  );
}

