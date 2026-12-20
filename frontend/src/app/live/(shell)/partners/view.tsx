"use client";
import { useState, type FormEvent } from "react";
import { Button, EmptyState, Field, InlineError, PageHeader, Panel, Section, TableWrap, inputStyles, td, th } from "@/components/ui";
import { api, errorText, type S } from "@/lib/live/api";
import { useApi } from "@/lib/live/hooks";
import { useLiveSession } from "@/lib/live/session";
import { AREAS, CONDITIONS, areaById, areaNear, cap } from "@/lib/live/places";
import { kg, type Collector, type Partner } from "@/lib/live/types";

const TYPES = ["reuse", "upcycle", "compost", "biogas"] as const;

function VerifiedTag({ ok }: { ok: boolean }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${ok ? "bg-forest/10 text-forest ring-forest/20" : "bg-amber-50 text-amber-800 ring-amber-200"}`}>
      {ok ? "Verified" : "Waiting for verification"}
    </span>
  );
}

function PartnerForm({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState("");
  const [type, setType] = useState<(typeof TYPES)[number]>("compost");
  const [area, setArea] = useState(AREAS[0].id);
  const [radius, setRadius] = useState("30");
  const [capacity, setCapacity] = useState("100");
  const [cost, setCost] = useState("1");
  const [conds, setConds] = useState<string[]>([...CONDITIONS]);
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(ev: FormEvent) {
    ev.preventDefault();
    if (conds.length === 0) return setError("Choose at least one condition you accept.");
    setBusy(true);
    setError(null);
    const a = areaById(area);
    const body = {
      name: name.trim(),
      partner_type: type,
      address: a.name,
      ...(phone.trim() ? { contact_phone: phone.trim() } : {}),
      service_area: { label: a.name, location: { lat: a.lat, lon: a.lon }, radius_km: Number(radius) },
      accepted_flowers: [],
      accepted_conditions: conds,
      capacity_kg: Number(capacity),
      processing_cost_per_kg: Number(cost),
      is_available: true,
    } as S["PartnerCreate"];
    try {
      await api.post("/v1/partners", body);
      setName("");
      onDone();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Facility name" htmlFor="p-name">
          <input id="p-name" required maxLength={160} value={name} onChange={(e) => setName(e.target.value)} className={inputStyles} />
        </Field>
        <Field label="Recovery type" htmlFor="p-type">
          <select id="p-type" value={type} onChange={(e) => setType(e.target.value as (typeof TYPES)[number])} className={inputStyles}>
            {TYPES.map((t) => <option key={t} value={t}>{cap(t)}</option>)}
          </select>
        </Field>
        <Field label="Area" htmlFor="p-area">
          <select id="p-area" value={area} onChange={(e) => setArea(e.target.value)} className={inputStyles}>
            {AREAS.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </Field>
        <Field label="Pickup radius (km)" htmlFor="p-radius">
          <input id="p-radius" type="number" min={1} max={60} required value={radius} onChange={(e) => setRadius(e.target.value)} className={inputStyles} />
        </Field>
        <Field label="Daily capacity (kg)" htmlFor="p-cap">
          <input id="p-cap" type="number" min={1} required value={capacity} onChange={(e) => setCapacity(e.target.value)} className={inputStyles} />
        </Field>
        <Field label="Processing cost (INR per kg)" htmlFor="p-cost">
          <input id="p-cost" type="number" min={0} step="0.1" required value={cost} onChange={(e) => setCost(e.target.value)} className={inputStyles} />
        </Field>
        <Field label="Contact phone (optional)" htmlFor="p-phone" hint="Hidden from other users.">
          <input id="p-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputStyles} aria-describedby="p-phone-hint" />
        </Field>
      </div>
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-stone-800">Conditions you accept</legend>
        <div className="flex flex-wrap gap-2">
          {CONDITIONS.map((c) => {
            const on = conds.includes(c);
            return (
              <label key={c} className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm has-focus-visible:outline-2 has-focus-visible:outline-forest ${on ? "border-forest bg-forest text-ivory" : "border-forest/25 bg-white/80 text-forest"}`}>
                <input type="checkbox" className="sr-only" checked={on} onChange={() => setConds((p) => (on ? p.filter((x) => x !== c) : [...p, c]))} />
                {cap(c)}
              </label>
            );
          })}
        </div>
      </fieldset>
      <InlineError message={error} />
      <Button type="submit" disabled={busy || !name.trim()}>{busy ? "Saving" : "Register facility"}</Button>
    </form>
  );
}

export function PartnersView() {
  const { user } = useLiveSession();
  const isAdmin = user?.role === "admin";
  const isRecycler = user?.role === "recycler";
  const partners = useApi<Partner[]>("/v1/partners", isRecycler ? { mine: true } : undefined);
  const collectors = useApi<Collector[]>(isAdmin ? "/v1/collectors" : null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function verify(kind: "partners" | "collectors", id: string, verified: boolean) {
    setActionError(null);
    try {
      await api.post(`/v1/${kind}/${id}/verify`, { verified, note: verified ? "Approved by coordinator" : "Revoked by coordinator" });
      void (kind === "partners" ? partners.reload() : collectors.reload());
    } catch (e) {
      setActionError(errorText(e));
    }
  }

  async function toggleAvailable(p: Partner) {
    setActionError(null);
    try {
      await api.patch(`/v1/partners/${p.partner_id}`, { is_available: !p.is_available });
      void partners.reload();
    } catch (e) {
      setActionError(errorText(e));
    }
  }

  return (
    <>
      <PageHeader
        title={isRecycler ? "Your facilities" : "Partner network"}
        description={isAdmin ? "Approve new partners and collectors. Unverified ones receive no work." : "Recovery partners that can take floral waste."}
      />
      <InlineError message={actionError ?? partners.error} />
      <Section title={isRecycler ? "Registered facilities" : "Recovery partners"}>
        {partners.data && partners.data.length === 0 ? (
          <EmptyState title="No facilities yet" description={isRecycler ? "Register your facility below. The coordinator verifies it before work is sent." : "No partners have registered yet."} />
        ) : (
          <TableWrap caption="Recovery partners" minWidth={760}>
            <thead>
              <tr>
                <th className={th} scope="col">Partner</th>
                <th className={th} scope="col">Type</th>
                <th className={`${th} text-right`} scope="col">Free capacity</th>
                <th className={th} scope="col">Accepts</th>
                <th className={th} scope="col">Status</th>
                {(isAdmin || isRecycler) && <th className={th} scope="col"><span className="sr-only">Actions</span></th>}
              </tr>
            </thead>
            <tbody>
              {(partners.data ?? []).map((p) => (
                <tr key={p.partner_id}>
                  <td className={td}>
                    <span className="font-bold text-forest">{p.name}</span>
                    <span className="block text-xs text-stone-600">{p.service_area.label ?? areaNear(p.service_area.location.lat, p.service_area.location.lon)}, {p.service_area.radius_km} km radius</span>
                  </td>
                  <td className={td}>{cap(p.partner_type)}</td>
                  <td className={`${td} text-right tabular-nums`}>{kg(p.available_capacity_kg)} of {kg(p.capacity_kg)}</td>
                  <td className={`${td} text-xs`}>{p.accepted_conditions.map(cap).join(", ")}</td>
                  <td className={td}>
                    <VerifiedTag ok={p.is_verified} />
                    {!p.is_available && <span className="mt-1 block text-xs text-stone-600">Paused</span>}
                  </td>
                  {isAdmin && (
                    <td className={td}>
                      <Button variant={p.is_verified ? "quiet" : "primary"} onClick={() => void verify("partners", p.partner_id, !p.is_verified)}>
                        {p.is_verified ? "Revoke" : "Verify"}
                      </Button>
                    </td>
                  )}
                  {isRecycler && (
                    <td className={td}>
                      <Button variant="quiet" onClick={() => void toggleAvailable(p)}>{p.is_available ? "Pause" : "Resume"}</Button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Section>

      {isRecycler && (
        <Section title="Register a facility">
          <Panel>
            <PartnerForm onDone={() => void partners.reload()} />
          </Panel>
        </Section>
      )}

      {isAdmin && (
        <Section title="Collectors">
          <InlineError message={collectors.error} />
          {collectors.data && collectors.data.length === 0 ? (
            <EmptyState title="No collectors yet" description="Collectors appear here after they sign up and create a profile." />
          ) : (
            <TableWrap caption="Collectors" minWidth={640}>
              <thead>
                <tr>
                  <th className={th} scope="col">Collector</th>
                  <th className={`${th} text-right`} scope="col">Vehicle</th>
                  <th className={`${th} text-right`} scope="col">Radius</th>
                  <th className={th} scope="col">Status</th>
                  <th className={th} scope="col"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {(collectors.data ?? []).map((c) => (
                  <tr key={c.collector_id}>
                    <td className={td}>
                      <span className="font-bold text-forest">{c.name}</span>
                      <span className="block text-xs text-stone-600">Near {areaNear(c.base_location.lat, c.base_location.lon)}</span>
                    </td>
                    <td className={`${td} text-right tabular-nums`}>{kg(c.vehicle_capacity_kg)}</td>
                    <td className={`${td} text-right tabular-nums`}>{c.service_radius_km} km</td>
                    <td className={td}><VerifiedTag ok={c.is_verified} /></td>
                    <td className={td}>
                      <Button variant={c.is_verified ? "quiet" : "primary"} onClick={() => void verify("collectors", c.collector_id, !c.is_verified)}>
                        {c.is_verified ? "Revoke" : "Verify"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          )}
        </Section>
      )}
    </>
  );
}
