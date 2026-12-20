"use client";

import { useState, type FormEvent } from "react";
import { MapPin } from "lucide-react";
import type { Partner } from "@/lib/domain";
import { CONDITIONS } from "@/lib/domain";
import { capitalize, conditionLabel, formatCost, formatKg, kindLabel } from "@/lib/format";
import { partnerHeldKg } from "@/lib/selectors";
import { updatePartner, useAppState } from "@/lib/store";
import type { Condition } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button, CapacityBar, Figure, InlineError, PageHeader, Pill, SyntheticNotice, inputStyles } from "@/components/ui";

function PartnerEditor({ partner, held }: { partner: Partner; held: number }) {
  const [capacity, setCapacity] = useState(String(partner.capacity_kg));
  const [conditions, setConditions] = useState<Condition[]>(partner.accepted_conditions);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const errId = `${partner.id}-err`;

  function save(e: FormEvent) {
    e.preventDefault();
    const r = updatePartner(partner.id, { capacity_kg: Number(capacity), accepted_conditions: conditions });
    setError(r.ok ? null : r.error);
    setSaved(r.ok);
  }

  return (
    <form onSubmit={save} noValidate className="mt-4 space-y-3 border-t border-stone-100 pt-4">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor={`${partner.id}-cap`} className="mb-1 block text-xs font-medium text-stone-700">
            Capacity this cycle (kg)
          </label>
          <input
            id={`${partner.id}-cap`}
            type="number"
            inputMode="decimal"
            min={held}
            step="any"
            className={cn(inputStyles, "w-36 tabular-nums")}
            value={capacity}
            aria-invalid={error ? true : undefined}
            aria-describedby={errId}
            onChange={(e) => {
              setCapacity(e.target.value);
              setSaved(false);
            }}
          />
        </div>
        <fieldset>
          <legend className="mb-1 text-xs font-medium text-stone-700">Accepts</legend>
          <div className="flex flex-wrap gap-1.5">
            {CONDITIONS.map((c) => (
              <label
                key={c}
                className="cursor-pointer rounded-md border border-stone-300 px-2 py-1 text-xs has-checked:border-forest has-checked:bg-forest has-checked:text-ivory"
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={conditions.includes(c)}
                  onChange={() => {
                    setConditions((cs) => (cs.includes(c) ? cs.filter((x) => x !== c) : [...cs, c]));
                    setSaved(false);
                  }}
                />
                {conditionLabel[c]}
              </label>
            ))}
          </div>
        </fieldset>
        <Button type="submit" variant="secondary">
          Save
        </Button>
      </div>
      <InlineError id={errId} message={error} />
      {saved && (
        <p role="status" className="text-xs text-forest">
          Saved. The next planner run uses these values.
        </p>
      )}
    </form>
  );
}

export function PartnersView() {
  const s = useAppState();
  const canEdit = s.role === "recycler" || s.role === "admin";
  const available = s.partners.filter((p) => p.is_available);
  const total = available.reduce((sum, p) => sum + p.capacity_kg, 0);
  const held = available.reduce((sum, p) => sum + partnerHeldKg(s, p.id), 0);

  return (
    <>
      <PageHeader
        title="Partner network"
        description="Recovery partners, what material they accept, and how much they can take this cycle."
      />
      <SyntheticNotice />

      <dl className="mb-10 grid grid-cols-2 gap-6 sm:grid-cols-4">
        <Figure label="Partners online" value={`${available.length} of ${s.partners.length}`} />
        <Figure label="Capacity online" value={formatKg(total)} />
        <Figure label="Committed" value={formatKg(held)} note="On the way or awaiting processing" />
        <Figure label="Free" value={formatKg(Math.max(0, total - held))} tone="good" />
      </dl>

      <ul className="space-y-4">
        {s.partners.map((p) => {
          const pHeld = partnerHeldKg(s, p.id);
          return (
            <li key={p.id} className={cn("rounded-xl border bg-white p-5", p.is_available ? "border-stone-200" : "border-dashed border-stone-300")}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-stone-600">{kindLabel[p.kind]}</p>
                  <h2 className="text-base font-semibold text-balance">{p.name}</h2>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-stone-600">
                    <MapPin className="size-3.5" aria-hidden />
                    {p.location} · serves {p.service_area.toLowerCase()}
                  </p>
                </div>
                <label className="flex min-h-10 items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    role="switch"
                    className="size-4 accent-forest"
                    checked={p.is_available}
                    disabled={!canEdit}
                    onChange={(e) => updatePartner(p.id, { is_available: e.target.checked })}
                  />
                  <span className={p.is_available ? "font-medium text-forest" : "text-stone-600"}>
                    {p.is_available ? "Taking material" : "Not taking material"}
                  </span>
                </label>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="md:col-span-2">
                  <CapacityBar used={pHeld} capacity={p.capacity_kg} label="Committed this cycle" />
                </div>
                <p className="text-sm text-stone-700">
                  Processing <span className="font-medium tabular-nums">{formatCost(p.processing_cost_per_kg)}</span> per kg
                </p>
              </div>

              <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                <div className="flex flex-wrap items-center gap-1">
                  <span className="mr-1 text-stone-600">Flowers:</span>
                  {p.accepted_flower_types.length === 0 ? (
                    <Pill>All types</Pill>
                  ) : (
                    p.accepted_flower_types.map((t) => <Pill key={t}>{capitalize(t)}</Pill>)
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <span className="mr-1 text-stone-600">Conditions:</span>
                  {p.accepted_conditions.map((c) => (
                    <Pill key={c}>{conditionLabel[c]}</Pill>
                  ))}
                </div>
              </div>

              {canEdit && <PartnerEditor key={p.id} partner={p} held={pHeld} />}
            </li>
          );
        })}
      </ul>
    </>
  );
}
