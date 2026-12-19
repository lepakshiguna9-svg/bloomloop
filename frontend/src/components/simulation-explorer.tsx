"use client";

import { useState } from "react";
import { RotateCcw, TriangleAlert } from "lucide-react";
import { formatCost, formatKg, formatPercent, reasonLabel } from "@/lib/format";
import type { AllocationResult, RecoveryFacility, SimulationResult } from "@/lib/types";
import { Card, SolverStatusBadge } from "@/components/ui";

const keyFor = (disabled: Set<string>) => [...disabled].sort().join("|");

const sumKg = (rows: { quantity_kg: number }[]) => rows.reduce((s, r) => s + r.quantity_kg, 0);

function Summary({
  title,
  result,
  totalKg,
  facilityName,
}: {
  title: string;
  result: AllocationResult;
  totalKg: number;
  facilityName: (id: string) => string;
}) {
  const recovered = sumKg(result.allocations);
  const byFacility = new Map<string, number>();
  for (const a of result.allocations) {
    byFacility.set(a.facility_id, (byFacility.get(a.facility_id) ?? 0) + a.quantity_kg);
  }

  return (
    <Card>
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-stone-700">{title}</h2>
        <SolverStatusBadge status={result.solver_status} />
      </div>
      <dl className="grid grid-cols-3 gap-3 text-sm">
        <div>
          <dt className="text-stone-500">Total cost</dt>
          <dd className="text-lg font-semibold tabular-nums">{formatCost(result.total_cost)}</dd>
        </div>
        <div>
          <dt className="text-stone-500">Recovered</dt>
          <dd className="text-lg font-semibold tabular-nums">{formatKg(recovered)}</dd>
        </div>
        <div>
          <dt className="text-stone-500">Rate</dt>
          <dd className="text-lg font-semibold tabular-nums">
            {formatPercent(totalKg > 0 ? (recovered / totalKg) * 100 : 0)}
          </dd>
        </div>
      </dl>
      {byFacility.size === 0 ? (
        <p className="mt-4 text-sm text-stone-500">No waste is allocated to any facility.</p>
      ) : (
        <ul className="mt-4 divide-y divide-stone-100 text-sm">
          {[...byFacility.entries()].map(([id, kg]) => (
            <li key={id} className="flex justify-between py-2">
              <span>{facilityName(id)}</span>
              <span className="tabular-nums text-stone-600">{formatKg(kg)}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function SimulationExplorer({
  facilities,
  scenarios,
}: {
  facilities: RecoveryFacility[];
  scenarios: Record<string, SimulationResult>;
}) {
  const [disabled, setDisabled] = useState<Set<string>>(new Set());

  const result = scenarios[keyFor(disabled)];
  const baseline = scenarios[""].baseline;
  const facilityName = (id: string) => facilities.find((f) => f.id === id)?.name ?? id;
  const totalKg = sumKg(baseline.allocations) + sumKg(baseline.unallocated_batches);

  const toggle = (id: string) =>
    setDisabled((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const unallocatedKg = sumKg(result.scenario.unallocated_batches);
  const costDroppedBecauseOfLostWaste = result.cost_delta < 0 && unallocatedKg > 0;

  return (
    <>
      <Card title="Take facilities offline" className="mb-6">
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {facilities.map((f) => {
            const off = disabled.has(f.id);
            return (
              <li key={f.id}>
                <label
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm transition-colors ${
                    off
                      ? "border-rose-200 bg-rose-50"
                      : "border-stone-200 bg-white hover:bg-stone-50"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={off}
                    onChange={() => toggle(f.id)}
                    className="size-4 accent-rose-600"
                  />
                  <span className="flex-1">
                    <span className="block font-medium">{f.name}</span>
                    <span className="block text-xs text-stone-500">{f.location}</span>
                  </span>
                  <span
                    className={`text-xs font-medium ${off ? "text-rose-700" : "text-emerald-700"}`}
                  >
                    {off ? "Offline" : "Online"}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          onClick={() => setDisabled(new Set())}
          disabled={disabled.size === 0}
          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-stone-300 px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <RotateCcw className="size-4" aria-hidden />
          Reset
        </button>
      </Card>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <p className="text-sm text-stone-500">Cost change</p>
          <p
            className={`mt-2 text-3xl font-semibold tracking-tight tabular-nums ${
              result.cost_delta > 0
                ? "text-rose-700"
                : result.cost_delta < 0
                  ? "text-amber-700"
                  : "text-stone-900"
            }`}
          >
            {result.cost_delta > 0 ? "+" : ""}
            {formatCost(result.cost_delta)}
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <p className="text-sm text-stone-500">Waste with no facility</p>
          <p
            className={`mt-2 text-3xl font-semibold tracking-tight tabular-nums ${
              unallocatedKg > 0 ? "text-rose-700" : "text-emerald-700"
            }`}
          >
            {formatKg(unallocatedKg)}
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <p className="text-sm text-stone-500">Offline facilities</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums">
            {disabled.size} <span className="text-lg text-stone-400">of {facilities.length}</span>
          </p>
        </div>
      </div>

      {costDroppedBecauseOfLostWaste && (
        <p className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          The cost is lower only because {formatKg(unallocatedKg)} of waste is no longer processed.
          That is waste lost, not a saving.
        </p>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Summary title="Baseline" result={result.baseline} totalKg={totalKg} facilityName={facilityName} />
        <Summary
          title="With selected facilities offline"
          result={result.scenario}
          totalKg={totalKg}
          facilityName={facilityName}
        />
      </div>

      {result.scenario.unallocated_batches.length > 0 && (
        <Card className="mt-6 border-amber-200 bg-amber-50">
          <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-amber-900">
            <TriangleAlert className="size-4" aria-hidden />
            Waste with no facility
          </h2>
          <ul className="space-y-1 text-sm text-amber-900">
            {result.scenario.unallocated_batches.map((u) => (
              <li key={u.batch_id}>
                <span className="font-mono text-xs">{u.batch_id}</span>, {formatKg(u.quantity_kg)}.{" "}
                {reasonLabel[u.reason]}.
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
