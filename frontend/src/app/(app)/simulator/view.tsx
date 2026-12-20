"use client";

import { useState } from "react";
import { Plus, RotateCcw, X } from "lucide-react";
import type { Partner } from "@/lib/domain";
import { CONDITIONS } from "@/lib/domain";
import { buildTransportCosts } from "@/lib/demo/places";
import { DEMO_NOW } from "@/lib/demo/seed";
import { compareResults, solve } from "@/lib/engine/solver";
import { capitalize, conditionLabel, FLOWER_TYPES, formatCost, formatKg, formatPercent, pct } from "@/lib/format";
import { eventById, explainReasons, planningPartners, planningPool, venueOf } from "@/lib/selectors";
import { useAppState } from "@/lib/store";
import type { AllocationResult, Condition, WasteBatch } from "@/lib/types";
import { cn } from "@/lib/utils";
import { FlowChart, UnplacedList, planFlows } from "@/components/plan-details";
import { Button, CapacityBar, EmptyState, Figure, PageHeader, Panel, Section, SyntheticNotice, inputStyles } from "@/components/ui";

interface ExtraEvent {
  venue_id: string;
  flower: string;
  condition: Condition;
  kg: string;
}

const DELAYS = [0, 12, 24, 36, 48];
const kg = (rows: { quantity_kg: number }[]) => rows.reduce((s, r) => s + r.quantity_kg, 0);

function usedBy(result: AllocationResult, partnerId: string) {
  return kg(result.allocations.filter((a) => a.facility_id === partnerId));
}

export function SimulatorView() {
  const s = useAppState();
  const pool = planningPool(s);
  const partners = planningPartners(s);

  const [online, setOnline] = useState<Record<string, boolean>>({});
  const [capacity, setCapacity] = useState<Record<string, string>>({});
  const [extras, setExtras] = useState<ExtraEvent[]>([]);
  const [delay, setDelay] = useState(0);

  /** Online in reality but with no free capacity left this cycle. */
  const isFull = (p: Partner) => !p.is_available && (s.partners.find((x) => x.id === p.id)?.is_available ?? false);
  const isOnline = (p: Partner) => online[p.id] ?? p.is_available;
  const capOf = (p: Partner) => {
    const v = Number(capacity[p.id]);
    return capacity[p.id] !== undefined && capacity[p.id] !== "" && v > 0 ? v : p.capacity_kg;
  };
  const changed = Object.keys(online).length > 0 || Object.values(capacity).some((v) => v !== "") || extras.length > 0 || delay > 0;

  const reset = () => {
    setOnline({});
    setCapacity({});
    setExtras([]);
    setDelay(0);
  };

  if (pool.length === 0) {
    return (
      <>
        <PageHeader title="What-if simulator" />
        <EmptyState
          title="Nothing to simulate"
          description="The simulator replans declared waste that does not have a plan yet. Declare waste on an event first."
        />
      </>
    );
  }

  // Hypothetical batches live only in this page's state.
  const extraBatches = extras
    .map((x, i) => ({
      id: `sim-extra-${i}`,
      event_id: `sim-extra-${i}`,
      flower_types: [x.flower],
      condition: x.condition,
      quantity_kg: Number(x.kg),
      available_from: DEMO_NOW,
      available_until: new Date(Date.parse(DEMO_NOW) + 72 * 3_600_000).toISOString(),
      source_location: s.venues.find((v) => v.id === x.venue_id)?.name ?? "",
      venue_id: x.venue_id,
    }))
    .filter((b) => b.quantity_kg > 0);

  const venueFor = (eventId: string) => {
    const extra = extraBatches.find((b) => b.event_id === eventId);
    return extra ? s.venues.find((v) => v.id === extra.venue_id) : venueOf(s, eventById(s, eventId));
  };

  const scenarioPartners: Partner[] = partners.map((p) => ({ ...p, is_available: isOnline(p), capacity_kg: capOf(p) }));
  const baseCosts = buildTransportCosts(pool, venueFor, partners, s.rejected_pairs);
  const scenarioBatches: (WasteBatch & { event_id: string })[] = [...pool, ...extraBatches];
  const scenarioCosts = buildTransportCosts(scenarioBatches, venueFor, scenarioPartners, s.rejected_pairs);
  const horizon = new Date(Date.parse(DEMO_NOW) + delay * 3_600_000).toISOString();

  const intendedOnline = partners.filter((p) => online[p.id] ?? (p.is_available || isFull(p)));
  const baseline = explainReasons(s, solve(pool, partners, baseCosts, DEMO_NOW), pool);
  const scenario = explainReasons(s, solve(scenarioBatches, scenarioPartners, scenarioCosts, horizon), scenarioBatches, intendedOnline);
  const diff = compareResults(baseline, scenario);

  const baseOffered = kg(pool);
  const scenOffered = kg(scenarioBatches);
  const basePlaced = kg(baseline.allocations);
  const scenPlaced = kg(scenario.allocations);
  const recoveryDelta = pct(scenPlaced, scenOffered) - pct(basePlaced, baseOffered);
  const nameOf = (batchId: string) =>
    batchId.startsWith("sim-extra-") ? `Hypothetical event ${Number(batchId.slice(10)) + 1}` : eventById(s, pool.find((b) => b.id === batchId)?.event_id ?? "")?.name ?? batchId;
  const full = scenarioPartners.filter((p) => p.is_available && usedBy(scenario, p.id) >= p.capacity_kg - 1e-6);

  return (
    <>
      <PageHeader
        title="What-if simulator"
        description="Change partners, capacity, events or timing and see how the recovery plan responds. Nothing here changes real data."
      >
        <Button variant="secondary" onClick={reset} disabled={!changed}>
          <RotateCcw className="size-4" aria-hidden />
          Reset scenario
        </Button>
      </PageHeader>
      <SyntheticNotice />

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-5">
        <div className="space-y-8 xl:col-span-2">
          <Section title="Partners">
            <ul className="space-y-2">
              {partners.map((p) => (
                <li
                  key={p.id}
                  className={cn("rounded-xl border bg-white p-3", isOnline(p) ? "border-stone-200" : "border-rose-200 bg-rose-50/50")}
                >
                  <div className="flex items-center justify-between gap-3">
                    <label className="flex min-h-8 min-w-0 items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        role="switch"
                        className="size-4 accent-forest"
                        checked={isOnline(p)}
                        onChange={(e) => setOnline((o) => ({ ...o, [p.id]: e.target.checked }))}
                      />
                      <span className="truncate font-medium">{p.name}</span>
                    </label>
                    <span className={cn("shrink-0 text-xs", isOnline(p) ? "text-forest" : isFull(p) ? "text-amber-700" : "text-rose-700")}>
                      {isOnline(p) ? "Online" : isFull(p) && online[p.id] === undefined ? "Full this cycle" : "Offline"}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <label htmlFor={`cap-${p.id}`} className="text-xs text-stone-600">
                      Free capacity (kg)
                    </label>
                    <input
                      id={`cap-${p.id}`}
                      type="number"
                      inputMode="decimal"
                      min={1}
                      step="any"
                      className={cn(inputStyles, "w-28 py-1 tabular-nums")}
                      placeholder={isFull(p) ? "0" : String(p.capacity_kg)}
                      value={capacity[p.id] ?? ""}
                      onChange={(e) => setCapacity((c) => ({ ...c, [p.id]: e.target.value }))}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </Section>

          <Section title="Extra event" description="Add a hypothetical event's waste to the same planning cycle.">
            <ul className="space-y-2">
              {extras.map((x, i) => {
                const set = (patch: Partial<ExtraEvent>) => setExtras((xs) => xs.map((y, j) => (j === i ? { ...y, ...patch } : y)));
                return (
                  <li key={i} className="rounded-xl border border-stone-200 bg-white p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <p className="text-sm font-medium">Hypothetical event {i + 1}</p>
                      <Button variant="quiet" aria-label={`Remove hypothetical event ${i + 1}`} onClick={() => setExtras((xs) => xs.filter((_, j) => j !== i))}>
                        <X className="size-4" aria-hidden />
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="col-span-2 text-xs text-stone-600">
                        Venue
                        <select className={cn(inputStyles, "mt-1")} value={x.venue_id} onChange={(e) => set({ venue_id: e.target.value })}>
                          {s.venues.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.name}, {v.area}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="text-xs text-stone-600">
                        Flower
                        <select className={cn(inputStyles, "mt-1")} value={x.flower} onChange={(e) => set({ flower: e.target.value })}>
                          {FLOWER_TYPES.map((t) => (
                            <option key={t} value={t}>
                              {capitalize(t)}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="text-xs text-stone-600">
                        Condition
                        <select className={cn(inputStyles, "mt-1")} value={x.condition} onChange={(e) => set({ condition: e.target.value as Condition })}>
                          {CONDITIONS.map((c) => (
                            <option key={c} value={c}>
                              {conditionLabel[c]}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="col-span-2 text-xs text-stone-600">
                        Weight (kg)
                        <input
                          type="number"
                          inputMode="decimal"
                          min={0}
                          step="any"
                          className={cn(inputStyles, "mt-1 tabular-nums")}
                          value={x.kg}
                          onChange={(e) => set({ kg: e.target.value })}
                        />
                      </label>
                    </div>
                  </li>
                );
              })}
            </ul>
            <Button
              variant="secondary"
              className="mt-2"
              onClick={() => setExtras((xs) => [...xs, { venue_id: s.venues[0].id, flower: "marigold", condition: "wilting", kg: "150" }])}
            >
              <Plus className="size-4" aria-hidden />
              Add hypothetical event
            </Button>
          </Section>

          <Section title="Collection delay" description="Batches whose collect-by time passes during the delay are lost.">
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Collection delay">
              {DELAYS.map((h) => (
                <label
                  key={h}
                  className="cursor-pointer rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm tabular-nums has-checked:border-forest has-checked:bg-forest has-checked:text-ivory"
                >
                  <input type="radio" name="delay" className="sr-only" checked={delay === h} onChange={() => setDelay(h)} />
                  {h === 0 ? "No delay" : `${h} h`}
                </label>
              ))}
            </div>
          </Section>
        </div>

        <div className="xl:col-span-3" aria-live="polite">
          <Section title={changed ? "Scenario compared with the current plan" : "Current plan (change something to compare)"}>
            <dl className="grid grid-cols-2 gap-6 sm:grid-cols-3">
              <Figure
                label="Recovery"
                value={formatPercent(pct(scenPlaced, scenOffered))}
                note={changed ? `${recoveryDelta > 0 ? "+" : ""}${formatPercent(recoveryDelta)} vs ${formatPercent(pct(basePlaced, baseOffered))}` : undefined}
                tone={recoveryDelta < -1e-6 ? "bad" : "good"}
              />
              <Figure
                label="Unplaced"
                value={formatKg(scenOffered - scenPlaced)}
                note={changed ? `was ${formatKg(baseOffered - basePlaced)}` : undefined}
                tone={scenOffered - scenPlaced > baseOffered - basePlaced + 1e-6 ? "bad" : "default"}
              />
              <Figure
                label="Est. cost change"
                value={`${diff.cost_delta > 0 ? "+" : ""}${formatCost(diff.cost_delta)}`}
                note="Secondary to recovery"
              />
            </dl>

            {diff.cost_delta < 0 && scenPlaced < basePlaced && (
              <p className="mt-4 max-w-prose text-sm text-pretty text-amber-800">
                The cost is lower only because less waste is processed. That is waste lost, not a saving.
              </p>
            )}
          </Section>

          <Section title="Partner load in this scenario" description={full.length > 0 ? `${full.map((p) => p.name).join(", ")} ${full.length === 1 ? "is" : "are"} full.` : undefined}>
            <Panel className="space-y-4">
              {scenarioPartners.map((p) =>
                p.is_available ? (
                  <CapacityBar key={p.id} used={usedBy(scenario, p.id)} capacity={p.capacity_kg} label={p.name} />
                ) : (
                  <p key={p.id} className="text-xs text-stone-600">
                    {p.name}: {isFull(p) && online[p.id] === undefined ? "full, already committed" : "offline"}
                  </p>
                ),
              )}
            </Panel>
          </Section>

          <Section title="Material flow in this scenario">
            <Panel>
              <FlowChart links={planFlows(s, scenario, nameOf)} />
            </Panel>
          </Section>

          {scenario.unallocated_batches.length > 0 && (
            <Section title="Unplaced in this scenario">
              <UnplacedList s={s} result={scenario} nameOf={nameOf} />
            </Section>
          )}
        </div>
      </div>
    </>
  );
}
