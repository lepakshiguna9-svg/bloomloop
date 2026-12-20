"use client";

import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import type { Collection, CollectionStatus, PartnerKind, Role } from "@/lib/domain";
import { DEMO_NOW } from "@/lib/demo/seed";
import { capitalize, formatDateTime, formatKg, fromLocalInput, roleLabel, statusLabel, toLocalInput } from "@/lib/format";
import { batchById, eventById, partnerById, venueOf } from "@/lib/selectors";
import {
  confirmProcessed,
  confirmReceived,
  recordCollected,
  respondToRequest,
  schedulePickup,
  useAppState,
  type ActionResult,
} from "@/lib/store";
import { cn } from "@/lib/utils";
import { Button, CollectionStatusBadge, ConditionBadge, EmptyState, InlineError, PageHeader, SyntheticNotice, inputStyles } from "@/components/ui";

/** Who acts at each step. Admin can act everywhere so the demo can run from one seat. */
const ACTOR: Partial<Record<CollectionStatus, Role>> = {
  awaiting_partner: "recycler",
  accepted: "collector",
  scheduled: "collector",
  collected: "recycler",
  received: "recycler",
};

const ORDER: CollectionStatus[] = ["awaiting_partner", "accepted", "scheduled", "collected", "received", "processed", "rejected"];

const OUTPUTS: Record<PartnerKind, string[]> = {
  reuse: ["Garlands and petal products", "Potpourri"],
  upcycle: ["Incense", "Natural dye", "Essential oil"],
  compost: ["Compost", "Vermicompost"],
};

const canAct = (role: Role, status: CollectionStatus) => role === "admin" || ACTOR[status] === role;

function ActionForm({
  onSubmit,
  children,
  submitLabel,
}: {
  onSubmit: () => ActionResult<undefined>;
  children: ReactNode;
  submitLabel: string;
}) {
  const [error, setError] = useState<string | null>(null);
  function submit(e: FormEvent) {
    e.preventDefault();
    const r = onSubmit();
    setError(r.ok ? null : r.error);
  }
  return (
    <form onSubmit={submit} noValidate className="space-y-2">
      <div className="flex flex-wrap items-end gap-2">
        {children}
        <Button type="submit">{submitLabel}</Button>
      </div>
      <InlineError message={error} />
    </form>
  );
}

function KgInput({ id, label, value, onChange, max }: { id: string; label: string; value: string; onChange: (v: string) => void; max?: number }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-medium text-stone-700">
        {label}
      </label>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        min={0}
        max={max}
        step="any"
        className={cn(inputStyles, "w-32 tabular-nums")}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function Actions({ c, kind }: { c: Collection; kind: PartnerKind }) {
  const [note, setNote] = useState("");
  const [pickup, setPickup] = useState(toLocalInput(new Date(Date.parse(DEMO_NOW) + 3 * 3_600_000).toISOString()));
  const [collector, setCollector] = useState("Telangana Green Logistics");
  const [weight, setWeight] = useState(String(c.status === "scheduled" ? c.allocated_kg : c.status === "collected" ? c.collected_kg : c.received_kg));
  const [output, setOutput] = useState(OUTPUTS[kind][0]);
  const [error, setError] = useState<string | null>(null);

  switch (c.status) {
    case "awaiting_partner":
      return (
        <div className="space-y-2">
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-48 flex-1">
              <label htmlFor={`${c.id}-note`} className="mb-1 block text-xs font-medium text-stone-700">
                Note (optional, say why if rejecting)
              </label>
              <input id={`${c.id}-note`} className={inputStyles} value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
            <Button
              onClick={() => {
                const r = respondToRequest(c.id, true, note);
                setError(r.ok ? null : r.error);
              }}
            >
              Accept
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                const r = respondToRequest(c.id, false, note);
                setError(r.ok ? null : r.error);
              }}
            >
              Reject
            </Button>
          </div>
          <InlineError message={error} />
        </div>
      );
    case "accepted":
      return (
        <ActionForm submitLabel="Schedule pickup" onSubmit={() => schedulePickup(c.id, fromLocalInput(pickup), collector)}>
          <div>
            <label htmlFor={`${c.id}-pickup`} className="mb-1 block text-xs font-medium text-stone-700">
              Pickup (IST)
            </label>
            <input id={`${c.id}-pickup`} type="datetime-local" className={inputStyles} value={pickup} onChange={(e) => setPickup(e.target.value)} />
          </div>
          <div className="min-w-48 flex-1">
            <label htmlFor={`${c.id}-collector`} className="mb-1 block text-xs font-medium text-stone-700">
              Collection partner
            </label>
            <input id={`${c.id}-collector`} className={inputStyles} value={collector} onChange={(e) => setCollector(e.target.value)} />
          </div>
        </ActionForm>
      );
    case "scheduled":
      return (
        <ActionForm submitLabel="Record pickup" onSubmit={() => recordCollected(c.id, Number(weight))}>
          <KgInput id={`${c.id}-w`} label="Weight collected (kg)" value={weight} onChange={setWeight} max={c.allocated_kg} />
        </ActionForm>
      );
    case "collected":
      return (
        <ActionForm submitLabel="Confirm intake" onSubmit={() => confirmReceived(c.id, Number(weight))}>
          <KgInput id={`${c.id}-w`} label="Weight received (kg)" value={weight} onChange={setWeight} max={c.collected_kg} />
        </ActionForm>
      );
    case "received":
      return (
        <ActionForm submitLabel="Confirm processing" onSubmit={() => confirmProcessed(c.id, Number(weight), output)}>
          <KgInput id={`${c.id}-w`} label="Weight processed (kg)" value={weight} onChange={setWeight} max={c.received_kg} />
          <div>
            <label htmlFor={`${c.id}-out`} className="mb-1 block text-xs font-medium text-stone-700">
              Became
            </label>
            <input id={`${c.id}-out`} list={`${c.id}-outputs`} className={inputStyles} value={output} onChange={(e) => setOutput(e.target.value)} />
            <datalist id={`${c.id}-outputs`}>
              {OUTPUTS[kind].map((o) => (
                <option key={o} value={o} />
              ))}
            </datalist>
          </div>
        </ActionForm>
      );
    default:
      return null;
  }
}

function Row({ c }: { c: Collection }) {
  const s = useAppState();
  const b = batchById(s, c.batch_id);
  const e = eventById(s, c.event_id);
  const v = venueOf(s, e);
  const p = partnerById(s, c.partner_id);
  const actor = ACTOR[c.status];
  const mine = canAct(s.role, c.status);

  const weights = [
    ["Allocated", c.allocated_kg],
    ["Collected", c.collected_kg],
    ["Received", c.received_kg],
    ["Processed", c.processed_kg],
  ] as const;

  return (
    <li className="rounded-xl border border-stone-200 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium">
            {b?.flower_types.map(capitalize).join(", ")} <span className="text-stone-500">from</span> {e?.name}
          </p>
          <p className="mt-0.5 text-xs text-stone-600">
            {v?.name}, {v?.area} → {p?.name}, {p?.location}
            {b && <> · collect by {formatDateTime(b.available_until)}</>}
          </p>
          {c.pickup_at && (
            <p className="mt-0.5 text-xs text-stone-600">
              Pickup {formatDateTime(c.pickup_at)} by {c.collector}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {b && <ConditionBadge condition={b.condition} />}
          <CollectionStatusBadge status={c.status} />
        </div>
      </div>

      <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-xs">
        {weights.map(([label, value]) => (
          <div key={label} className="flex gap-1">
            <dt className="text-stone-600">{label}</dt>
            <dd className="font-medium tabular-nums">{value === undefined ? "Not yet" : formatKg(value)}</dd>
          </div>
        ))}
        {c.output && (
          <div className="flex gap-1">
            <dt className="text-stone-600">Became</dt>
            <dd className="font-medium">{c.output}</dd>
          </div>
        )}
      </dl>

      {actor && (
        <div className="mt-4 border-t border-stone-100 pt-4">
          {mine && p ? (
            <Actions key={c.status} c={c} kind={p.kind} />
          ) : (
            <p className="text-xs text-stone-600">
              Next step: {roleLabel[actor].toLowerCase()}. Switch role in the sidebar to act.
            </p>
          )}
        </div>
      )}
    </li>
  );
}

export function CollectionsView() {
  const s = useAppState();
  const [filter, setFilter] = useState<"mine" | "open" | "all">("mine");

  const rows = [...s.collections]
    .filter((c) => (filter === "all" ? true : filter === "open" ? ACTOR[c.status] !== undefined : canAct(s.role, c.status) && ACTOR[c.status] !== undefined))
    .sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status));

  const tabs = [
    ["mine", "Needs my action"],
    ["open", "All open"],
    ["all", "Everything"],
  ] as const;

  return (
    <>
      <PageHeader
        title="Collections"
        description="Each request moves from partner acceptance to pickup, intake and processing. Every weight is recorded at the step where it is measured."
      />
      <SyntheticNotice />

      <div className="mb-6 flex flex-wrap gap-2" role="radiogroup" aria-label="Show">
        {tabs.map(([key, label]) => (
          <label
            key={key}
            className="cursor-pointer rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm has-checked:border-forest has-checked:bg-forest has-checked:text-ivory"
          >
            <input type="radio" name="filter" className="sr-only" checked={filter === key} onChange={() => setFilter(key)} />
            {label}
          </label>
        ))}
      </div>

      {rows.length === 0 ? (
        <EmptyState
          image="empty-collections"
          title={filter === "mine" ? "Nothing needs your action" : "No collections yet"}
          description={
            s.collections.some((c) => ACTOR[c.status])
              ? "Other roles have open steps. Switch role in the sidebar, or show all open requests."
              : "Requests appear here after a recovery plan is sent to partners."
          }
          action={
            s.role === "admin" ? (
              <Link href="/planner" className="text-sm font-medium text-forest underline underline-offset-4">
                Open the recovery planner
              </Link>
            ) : undefined
          }
        />
      ) : (
        <ul className="space-y-3">
          {rows.map((c) => (
            <Row key={c.id} c={c} />
          ))}
        </ul>
      )}

      <p className="mt-8 text-xs text-stone-600">
        Status order: {ORDER.slice(0, 6).map((st) => statusLabel[st]).join(" → ")}.
      </p>
    </>
  );
}
