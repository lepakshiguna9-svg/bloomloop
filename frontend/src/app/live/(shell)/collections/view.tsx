"use client";
import { useState, type FormEvent } from "react";
import { Button, EmptyState, Field, InlineError, PageHeader, Panel, Section, inputStyles } from "@/components/ui";
import { api, errorText } from "@/lib/live/api";
import { uploadEvidence } from "@/lib/live/evidence";
import { useApi } from "@/lib/live/hooks";
import { useLiveSession, type LiveRole } from "@/lib/live/session";
import { cap, toLocalInput } from "@/lib/live/places";
import { collectionStatusLabel, kg, when, type Collection, type Collector, type Partner, type Recovery } from "@/lib/live/types";

const OUTPUTS = ["compost", "vermicompost", "biogas", "reused_decor", "natural_dye", "incense", "potpourri", "handmade_paper", "essential_oil", "other"] as const;
type Action = "claim" | "schedule" | "collect" | "deliver" | "recovery" | "assign" | "cancel";

function actionsFor(role: LiveRole, c: Collection): Action[] {
  const a: Action[] = [];
  const isAdmin = role === "admin";
  if (c.status === "pending_assignment") {
    if (role === "collector") a.push("claim");
    if (isAdmin) a.push("assign", "cancel");
  }
  if (c.status === "scheduled") {
    if (role === "collector") a.push("schedule", "collect");
    if (isAdmin) a.push("assign", "cancel");
  }
  if (c.status === "collected" && (role === "recycler" || isAdmin)) a.push("deliver");
  if (c.status === "delivered" && (role === "recycler" || isAdmin)) a.push("recovery");
  return a;
}

const actionLabel: Record<Action, string> = {
  claim: "Claim pickup",
  schedule: "Set pickup time",
  collect: "Confirm pickup",
  deliver: "Confirm intake",
  recovery: "Record processing",
  assign: "Assign collector",
  cancel: "Cancel",
};

function PhotoField({ id, label, required, onFile }: { id: string; label: string; required?: boolean; onFile: (f: File | null) => void }) {
  return (
    <Field label={label} htmlFor={id} hint="JPEG, PNG, WebP or PDF, up to 10 MB.">
      <input
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp,application/pdf"
        capture="environment"
        required={required}
        onChange={(e) => onFile(e.target.files?.[0] ?? null)}
        aria-describedby={`${id}-hint`}
        className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-forest file:px-3 file:py-2 file:text-sm file:font-semibold file:text-ivory"
      />
    </Field>
  );
}

function ActionForm({ action, c, collectors, onDone, onClose }: { action: Action; c: Collection; collectors: Collector[]; onDone: () => void; onClose: () => void }) {
  const [weight, setWeight] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [time, setTime] = useState(() => toLocalInput(new Date(c.window_start)));
  const [output, setOutput] = useState<(typeof OUTPUTS)[number]>("compost");
  const [outKg, setOutKg] = useState("");
  const [collector, setCollector] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const base = `/v1/collections/${c.collection_id}`;
  const verified = collectors.filter((x) => x.is_verified && x.is_available);

  async function submit(ev?: FormEvent) {
    ev?.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (action === "claim") await api.post(`${base}/claim`);
      if (action === "schedule") await api.patch(`${base}/schedule`, { pickup_time: new Date(time).toISOString() });
      if (action === "collect") {
        if (!file) throw new Error("Add a pickup photo.");
        const id = await uploadEvidence(c.collection_id, "pickup", file);
        await api.post(`${base}/collect`, { collected_kg: Number(weight), evidence_ids: [id] });
      }
      if (action === "deliver") {
        if (!file) throw new Error("Add an intake photo.");
        const id = await uploadEvidence(c.collection_id, "intake", file);
        await api.post(`${base}/deliver`, { received_kg: Number(weight), evidence_ids: [id] });
      }
      if (action === "recovery") {
        const ids = file ? [await uploadEvidence(c.collection_id, "processing", file)] : [];
        await api.post(`${base}/recovery`, {
          processed_kg: Number(weight),
          output_type: output,
          ...(outKg ? { output_quantity_kg: Number(outKg) } : {}),
          evidence_ids: ids,
        });
      }
      if (action === "assign") await api.post(`${base}/assign`, { collector_id: collector });
      if (action === "cancel") await api.post(`${base}/cancel`, { reason: reason.trim() || "Cancelled by coordinator" });
      onDone();
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  }

  const limit =
    action === "collect" ? `Up to ${kg(c.quantity_kg * 1.5)} (150% of planned).` :
    action === "deliver" ? `Up to ${kg((c.collected_kg ?? 0) * 1.05)} (105% of collected).` :
    action === "recovery" ? `Up to ${kg(c.received_kg ?? 0)} received.` : undefined;

  return (
    <form onSubmit={submit} className="mt-4 space-y-4 rounded-xl border border-forest/15 bg-cream/60 p-4">
      {action === "claim" && <p className="text-sm text-olive-2">Take this pickup. It moves to your schedule.</p>}
      {action === "schedule" && (
        <Field label="Pickup time" htmlFor={`t-${c.collection_id}`} hint={`Window ${when(c.window_start)} to ${when(c.window_end)}.`}>
          <input id={`t-${c.collection_id}`} type="datetime-local" required value={time} onChange={(e) => setTime(e.target.value)} className={inputStyles} aria-describedby={`t-${c.collection_id}-hint`} />
        </Field>
      )}
      {(action === "collect" || action === "deliver" || action === "recovery") && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label={action === "collect" ? "Collected weight (kg)" : action === "deliver" ? "Received weight (kg)" : "Processed weight (kg)"}
            htmlFor={`w-${c.collection_id}`}
            hint={limit}
          >
            <input id={`w-${c.collection_id}`} type="number" min={0.1} step="0.1" required value={weight} onChange={(e) => setWeight(e.target.value)} className={inputStyles} inputMode="decimal" aria-describedby={`w-${c.collection_id}-hint`} />
          </Field>
          <PhotoField
            id={`f-${c.collection_id}`}
            label={action === "collect" ? "Pickup photo" : action === "deliver" ? "Intake photo" : "Processing photo (optional)"}
            required={action !== "recovery"}
            onFile={setFile}
          />
        </div>
      )}
      {action === "recovery" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Output" htmlFor={`o-${c.collection_id}`}>
            <select id={`o-${c.collection_id}`} value={output} onChange={(e) => setOutput(e.target.value as (typeof OUTPUTS)[number])} className={inputStyles}>
              {OUTPUTS.map((o) => <option key={o} value={o}>{cap(o)}</option>)}
            </select>
          </Field>
          <Field label="Output quantity (kg, optional)" htmlFor={`oq-${c.collection_id}`}>
            <input id={`oq-${c.collection_id}`} type="number" min={0} step="0.1" value={outKg} onChange={(e) => setOutKg(e.target.value)} className={inputStyles} inputMode="decimal" />
          </Field>
        </div>
      )}
      {action === "assign" && (
        <Field label="Collector" htmlFor={`a-${c.collection_id}`} hint={verified.length === 0 ? "No verified collectors yet. Verify one in Partner network." : undefined}>
          <select id={`a-${c.collection_id}`} required value={collector} onChange={(e) => setCollector(e.target.value)} className={inputStyles}>
            <option value="">Choose a collector</option>
            {verified.map((x) => <option key={x.collector_id} value={x.collector_id}>{x.name} ({kg(x.vehicle_capacity_kg)})</option>)}
          </select>
        </Field>
      )}
      {action === "cancel" && (
        <Field label="Reason" htmlFor={`r-${c.collection_id}`} hint="The weight goes back to the batch and the partner's capacity.">
          <input id={`r-${c.collection_id}`} value={reason} onChange={(e) => setReason(e.target.value)} className={inputStyles} aria-describedby={`r-${c.collection_id}-hint`} />
        </Field>
      )}
      <InlineError message={error} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant={action === "cancel" ? "danger" : "primary"} disabled={busy || (action === "assign" && !collector)}>
          {busy ? "Saving" : actionLabel[action]}
        </Button>
        <Button variant="quiet" onClick={onClose}>Close</Button>
      </div>
    </form>
  );
}

function CollectionCard({ c, role, partnerName, collectors, onChanged }: { c: Collection; role: LiveRole; partnerName: string; collectors: Collector[]; onChanged: () => void }) {
  const [open, setOpen] = useState<Action | null>(null);
  const actions = actionsFor(role, c);
  const collectorName = collectors.find((x) => x.collector_id === c.collector_id)?.name;
  return (
    <Panel>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase text-olive-2">{collectionStatusLabel[c.status]}</p>
          <p className="mt-1 font-bold text-forest">
            {kg(c.quantity_kg)} from {c.pickup_location.label} to {partnerName}
          </p>
          <p className="mt-1 text-xs text-stone-600">
            {c.distance_km.toFixed(1)} km. {c.pickup_time ? `Pickup ${when(c.pickup_time)}` : `Window ${when(c.window_start)} to ${when(c.window_end)}`}
            {collectorName ? `. Collector: ${collectorName}` : ""}
          </p>
        </div>
        <dl className="flex gap-5 text-right text-xs">
          <div><dt className="text-olive-2">Collected</dt><dd className="font-bold tabular-nums">{c.collected_kg != null ? kg(c.collected_kg) : "Not yet"}</dd></div>
          <div><dt className="text-olive-2">Received</dt><dd className="font-bold tabular-nums">{c.received_kg != null ? kg(c.received_kg) : "Not yet"}</dd></div>
        </dl>
      </div>
      {actions.length > 0 && !open && (
        <div className="mt-4 flex flex-wrap gap-2">
          {actions.map((a) => (
            <Button key={a} variant={a === "cancel" ? "danger" : a === actions[0] ? "primary" : "secondary"} onClick={() => setOpen(a)}>
              {actionLabel[a]}
            </Button>
          ))}
        </div>
      )}
      {open && (
        <ActionForm
          action={open}
          c={c}
          collectors={collectors}
          onClose={() => setOpen(null)}
          onDone={() => {
            setOpen(null);
            onChanged();
          }}
        />
      )}
    </Panel>
  );
}

export function CollectionsView() {
  const { user } = useLiveSession();
  const role = user!.role;
  const collections = useApi<Collection[]>("/v1/collections");
  const partners = useApi<Partner[]>("/v1/partners");
  const collectors = useApi<Collector[]>(role === "admin" ? "/v1/collectors" : null);
  const records = useApi<Recovery[]>(role === "collector" ? null : "/v1/recovery-records");
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const names = new Map((partners.data ?? []).map((p) => [p.partner_id, p.name]));
  const list = [...(collections.data ?? [])].filter((c) => c.status !== "cancelled").sort((a, b) => a.window_start.localeCompare(b.window_start));
  const active = list.filter((c) => c.status !== "processed");
  const finished = list.filter((c) => c.status === "processed");

  async function verify(r: Recovery) {
    setVerifyError(null);
    try {
      await api.post(`/v1/recovery-records/${r.recovery_id}/verify`, { verified: true, note: "Photos match the weight log" });
      void records.reload();
    } catch (e) {
      setVerifyError(errorText(e));
    }
  }

  const refresh = () => {
    void collections.reload();
    void records.reload();
  };

  return (
    <>
      <PageHeader
        title="Collections"
        description={
          role === "collector" ? "Claim pickups near you, then confirm each one with the weight and a photo." :
          role === "recycler" ? "Confirm intake and processing for waste sent to your facilities." :
          "Every planned pickup, from the venue to the partner."
        }
      />
      <InlineError message={collections.error} />
      {collections.loading && !collections.data && <p className="text-sm text-olive-2" role="status">Loading</p>}
      <Section title="In progress">
        {collections.data && active.length === 0 ? (
          <EmptyState
            title="Nothing in progress"
            image="empty-collections"
            description={
              role === "collector" ? "New pickups appear here once the coordinator sends a plan and your profile is verified." :
              role === "recycler" ? "Waste sent to your facilities appears here after pickup." :
              "Run the recovery planner to create collections."
            }
          />
        ) : (
          <div className="space-y-3">
            {active.map((c) => (
              <CollectionCard key={c.collection_id} c={c} role={role} partnerName={names.get(c.partner_id) ?? c.dropoff_location.label} collectors={collectors.data ?? []} onChanged={refresh} />
            ))}
          </div>
        )}
      </Section>

      {finished.length > 0 && (
        <Section title="Processed">
          <div className="space-y-3">
            {finished.map((c) => (
              <CollectionCard key={c.collection_id} c={c} role={role} partnerName={names.get(c.partner_id) ?? c.dropoff_location.label} collectors={collectors.data ?? []} onChanged={refresh} />
            ))}
          </div>
        </Section>
      )}

      {records.data && records.data.length > 0 && (
        <Section title="Recovery records" description="Processed weight only counts as verified after the coordinator checks the photos.">
          <InlineError message={verifyError} />
          <ul className="divide-y divide-forest/10 rounded-2xl border border-forest/10 bg-white/80">
            {records.data.map((r) => (
              <li key={r.recovery_id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                <span>
                  <span className="font-bold text-forest">{kg(r.processed_kg)}</span> into {cap(r.output_type)}
                  {r.output_quantity_kg != null && ` (${kg(r.output_quantity_kg)} output)`}
                  <span className="block text-xs text-stone-600">{names.get(r.partner_id) ?? r.partner_id}</span>
                </span>
                {r.verified ? (
                  <span className="rounded-full bg-forest/10 px-2.5 py-0.5 text-xs font-medium text-forest ring-1 ring-forest/20 ring-inset">Verified</span>
                ) : role === "admin" ? (
                  <Button onClick={() => void verify(r)}>Verify</Button>
                ) : (
                  <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-amber-200 ring-inset">Waiting for verification</span>
                )}
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}
