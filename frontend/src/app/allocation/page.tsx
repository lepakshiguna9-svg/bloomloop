import { getAllocation, getBatches, getFacilities } from "@/lib/api";
import { formatCost, formatKg, reasonLabel } from "@/lib/format";
import {
  Card,
  PageHeader,
  SampleDataNotice,
  SolverStatusBadge,
  TableWrap,
  td,
  th,
} from "@/components/ui";
import { ArrowRight, CircleCheck } from "lucide-react";

export default async function AllocationPage() {
  const [{ result }, batches, facilities] = await Promise.all([
    getAllocation(),
    getBatches(),
    getFacilities(),
  ]);

  const facilityName = (id: string) => facilities.find((f) => f.id === id)?.name ?? id;
  const batchSource = (id: string) => batches.find((b) => b.id === id)?.source_location ?? "";

  return (
    <>
      <PageHeader
        title="Allocation"
        description="Which batch goes to which facility at the lowest total cost."
      >
        <SolverStatusBadge status={result.solver_status} />
      </PageHeader>
      <SampleDataNotice />

      <TableWrap caption="Recovery plan: waste allocated from each batch to each facility, with costs">
        <thead>
          <tr>
            <th className={th}>Batch</th>
            <th className={th} aria-hidden />
            <th className={th}>Facility</th>
            <th className={`${th} text-right`}>Quantity</th>
            <th className={`${th} text-right`}>Transport</th>
            <th className={`${th} text-right`}>Processing</th>
            <th className={`${th} text-right`}>Total</th>
          </tr>
        </thead>
        <tbody>
          {result.allocations.map((a) => (
            <tr key={`${a.batch_id}-${a.facility_id}`}>
              <td className={td}>
                <p className="font-mono text-xs">{a.batch_id}</p>
                <p className="text-xs text-stone-500">{batchSource(a.batch_id)}</p>
              </td>
              <td className={`${td} text-stone-400`}>
                <ArrowRight className="size-4" aria-hidden />
              </td>
              <td className={td}>{facilityName(a.facility_id)}</td>
              <td className={`${td} text-right tabular-nums`}>{formatKg(a.quantity_kg)}</td>
              <td className={`${td} text-right tabular-nums`}>{formatCost(a.transport_cost)}</td>
              <td className={`${td} text-right tabular-nums`}>{formatCost(a.processing_cost)}</td>
              <td className={`${td} text-right font-medium tabular-nums`}>
                {formatCost(a.transport_cost + a.processing_cost)}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td className={`${td} font-medium`} colSpan={6}>
              Total cost
            </td>
            <td className={`${td} text-right font-semibold tabular-nums`}>
              {formatCost(result.total_cost)}
            </td>
          </tr>
        </tfoot>
      </TableWrap>

      <Card title="Unallocated waste" className="mt-6">
        {result.unallocated_batches.length === 0 ? (
          <p className="flex items-center gap-2 text-sm text-forest">
            <CircleCheck className="size-4" aria-hidden />
            Every batch has a facility.
          </p>
        ) : (
          <ul className="space-y-2 text-sm">
            {result.unallocated_batches.map((u) => (
              <li key={u.batch_id}>
                <span className="font-mono text-xs">{u.batch_id}</span>, {formatKg(u.quantity_kg)}.{" "}
                <span className="text-stone-600">{reasonLabel[u.reason]}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
