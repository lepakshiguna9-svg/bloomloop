import { getBatches, getPlanStart } from "@/lib/api";
import { capitalize, formatKg, hoursBetween } from "@/lib/format";
import {
  ConditionBadge,
  PageHeader,
  Pill,
  SampleDataNotice,
  TableWrap,
  td,
  th,
} from "@/components/ui";

export default async function BatchesPage() {
  const [batches, planStart] = await Promise.all([getBatches(), getPlanStart()]);

  return (
    <>
      <PageHeader
        title="Waste batches"
        description="Floral waste waiting to be collected, with the time left before each batch is unrecoverable."
      />
      <SampleDataNotice />

      <TableWrap caption="Floral waste batches waiting for collection">
        <thead>
          <tr>
            <th className={th}>Batch</th>
            <th className={th}>Flowers</th>
            <th className={th}>Condition</th>
            <th className={`${th} text-right`}>Quantity</th>
            <th className={`${th} text-right`}>Time left</th>
            <th className={th}>Source</th>
          </tr>
        </thead>
        <tbody>
          {batches.map((b) => {
            const hoursLeft = hoursBetween(planStart, b.available_until);
            return (
              <tr key={b.id}>
                <td className={`${td} font-mono text-xs`}>{b.id}</td>
                <td className={td}>
                  <div className="flex flex-wrap gap-1">
                    {b.flower_types.map((t) => (
                      <Pill key={t}>{capitalize(t)}</Pill>
                    ))}
                  </div>
                </td>
                <td className={td}>
                  <ConditionBadge condition={b.condition} />
                </td>
                <td className={`${td} text-right tabular-nums`}>{formatKg(b.quantity_kg)}</td>
                <td
                  className={`${td} text-right tabular-nums ${
                    hoursLeft <= 6 ? "font-medium text-rose-700" : ""
                  }`}
                >
                  {hoursLeft} h
                </td>
                <td className={td}>{b.source_location}</td>
              </tr>
            );
          })}
        </tbody>
      </TableWrap>
    </>
  );
}
