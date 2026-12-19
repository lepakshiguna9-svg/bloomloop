import { getFacilities, getSimulation } from "@/lib/api";
import { formatCost, formatKg, formatPercent, reasonLabel } from "@/lib/format";
import type { AllocationResult } from "@/lib/types";
import { Card, PageHeader, SampleDataNotice, SolverStatusBadge } from "@/components/ui";
import { TriangleAlert } from "lucide-react";

function recoveredKg(r: AllocationResult) {
  return r.allocations.reduce((sum, a) => sum + a.quantity_kg, 0);
}

function Column({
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
  const recovered = recoveredKg(result);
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
      <ul className="mt-4 divide-y divide-stone-100 text-sm">
        {[...byFacility.entries()].map(([id, kg]) => (
          <li key={id} className="flex justify-between py-2">
            <span>{facilityName(id)}</span>
            <span className="tabular-nums text-stone-600">{formatKg(kg)}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export default async function SimulationPage() {
  const [{ scenario, result }, facilities] = await Promise.all([
    getSimulation(),
    getFacilities(),
  ]);

  const facilityName = (id: string) => facilities.find((f) => f.id === id)?.name ?? id;
  const totalKg = recoveredKg(result.baseline) +
    result.baseline.unallocated_batches.reduce((s, u) => s + u.quantity_kg, 0);

  return (
    <>
      <PageHeader
        title="Simulation"
        description="What happens to the plan if a facility stops working."
      />
      <SampleDataNotice />

      <Card className="mb-6">
        <p className="text-xs font-medium uppercase tracking-wide text-stone-500">Scenario</p>
        <p className="mt-1 text-lg font-semibold">{scenario.label}</p>
        <p className="mt-3 text-sm">
          Cost change:{" "}
          <span
            className={`font-semibold tabular-nums ${
              result.cost_delta > 0 ? "text-rose-700" : "text-emerald-700"
            }`}
          >
            {result.cost_delta > 0 ? "+" : ""}
            {formatCost(result.cost_delta)}
          </span>{" "}
          <span className="text-stone-500">(positive means more expensive)</span>
        </p>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Column
          title="Baseline"
          result={result.baseline}
          totalKg={totalKg}
          facilityName={facilityName}
        />
        <Column
          title="With scenario"
          result={result.scenario}
          totalKg={totalKg}
          facilityName={facilityName}
        />
      </div>

      {result.newly_unallocated.length > 0 && (
        <Card className="mt-6 border-amber-200 bg-amber-50">
          <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-amber-900">
            <TriangleAlert className="size-4" aria-hidden />
            Waste displaced by this scenario
          </h2>
          <ul className="space-y-1 text-sm text-amber-900">
            {result.newly_unallocated.map((u) => (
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
