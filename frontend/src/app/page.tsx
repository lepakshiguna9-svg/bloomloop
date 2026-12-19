import { getAllocation, getBatches, getFacilities } from "@/lib/api";
import { formatCost, formatKg, formatPercent } from "@/lib/format";
import { Card, PageHeader, SampleDataNotice, SolverStatusBadge, StatCard } from "@/components/ui";
import { UtilizationChart } from "@/components/utilization-chart";

export default async function DashboardPage() {
  const [{ report }, facilities, batches] = await Promise.all([
    getAllocation(),
    getFacilities(),
    getBatches(),
  ]);

  const chartData = facilities.map((f) => ({
    name: f.name.split(" ")[0],
    received: report.facility_utilization[f.id] ?? 0,
    capacity: f.capacity_kg,
  }));

  const transportShare =
    report.total_cost > 0 ? (report.total_transport_cost / report.total_cost) * 100 : 0;

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="How much floral waste is being recovered, and what it costs."
      >
        <SolverStatusBadge status={report.solver_status} />
      </PageHeader>
      <SampleDataNotice />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Waste collected"
          value={formatKg(report.total_generated_kg)}
          hint={`${batches.length} batches`}
        />
        <StatCard
          label="Recovered"
          value={formatKg(report.total_allocated_kg)}
          hint={`${formatKg(report.total_unallocated_kg)} unallocated`}
          tone="good"
        />
        <StatCard
          label="Recovery rate"
          value={formatPercent(report.recovery_percentage)}
          tone={report.recovery_percentage >= 100 ? "good" : "warn"}
        />
        <StatCard label="Total cost" value={formatCost(report.total_cost)} hint="cost units" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card title="Facility load (received vs capacity)" className="lg:col-span-2">
          <UtilizationChart data={chartData} />
        </Card>

        <Card title="Where the cost goes">
          <dl className="space-y-4 text-sm">
            <div>
              <div className="flex justify-between">
                <dt className="text-stone-600">Transport</dt>
                <dd className="font-medium tabular-nums">{formatCost(report.total_transport_cost)}</dd>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-stone-100">
                <div
                  className="h-full rounded-full bg-emerald-500"
                  style={{ width: `${transportShare}%` }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between">
                <dt className="text-stone-600">Processing</dt>
                <dd className="font-medium tabular-nums">
                  {formatCost(report.total_processing_cost)}
                </dd>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-stone-100">
                <div
                  className="h-full rounded-full bg-rose-400"
                  style={{ width: `${100 - transportShare}%` }}
                />
              </div>
            </div>
          </dl>
        </Card>
      </div>
    </>
  );
}
