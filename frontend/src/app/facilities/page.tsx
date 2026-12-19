import { getFacilities } from "@/lib/api";
import { capitalize, conditionLabel, formatCost, formatKg } from "@/lib/format";
import { Card, PageHeader, Pill, SampleDataNotice } from "@/components/ui";
import { MapPin } from "lucide-react";

export default async function FacilitiesPage() {
  const facilities = await getFacilities();

  return (
    <>
      <PageHeader
        title="Facilities"
        description="Recovery facilities, what they accept, and what they can take in."
      />
      <SampleDataNotice />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {facilities.map((f) => (
          <Card key={f.id}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold">{f.name}</h2>
                <p className="mt-1 flex items-center gap-1 text-xs text-stone-500">
                  <MapPin className="size-3.5" aria-hidden />
                  {f.location}
                </p>
              </div>
              <span
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                  f.is_available
                    ? "bg-emerald-50 text-emerald-800 ring-emerald-200"
                    : "bg-stone-100 text-stone-600 ring-stone-200"
                }`}
              >
                <span
                  className={`size-1.5 rounded-full ${f.is_available ? "bg-emerald-500" : "bg-stone-400"}`}
                />
                {f.is_available ? "Online" : "Offline"}
              </span>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-stone-500">Capacity</dt>
                <dd className="font-medium tabular-nums">{formatKg(f.capacity_kg)}</dd>
              </div>
              <div>
                <dt className="text-stone-500">Processing cost</dt>
                <dd className="font-medium tabular-nums">
                  {formatCost(f.processing_cost_per_kg)} / kg
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="mb-1 text-stone-500">Accepts flowers</dt>
                <dd className="flex flex-wrap gap-1">
                  {f.accepted_flower_types.length === 0 ? (
                    <Pill>All types</Pill>
                  ) : (
                    f.accepted_flower_types.map((t) => <Pill key={t}>{capitalize(t)}</Pill>)
                  )}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="mb-1 text-stone-500">Accepts conditions</dt>
                <dd className="flex flex-wrap gap-1">
                  {f.accepted_conditions.map((c) => (
                    <Pill key={c}>{conditionLabel[c]}</Pill>
                  ))}
                </dd>
              </div>
            </dl>
          </Card>
        ))}
      </div>
    </>
  );
}
