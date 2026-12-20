"use client";
import Link from "next/link";
import { ButtonLink, EmptyState, InlineError, PageHeader, TableWrap, td, th } from "@/components/ui";
import { useApi } from "@/lib/live/hooks";
import { useLiveSession } from "@/lib/live/session";
import { day, kg, type Ev } from "@/lib/live/types";
import { cap } from "@/lib/live/places";

export function EventsView() {
  const { user } = useLiveSession();
  const { data, error, loading } = useApi<Ev[]>("/v1/events");
  const canCreate = user?.role !== "admin";
  const events = [...(data ?? [])].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <>
      <PageHeader title="Events" description="Register an event before the day to get a waste forecast, then declare what was actually left.">
        {canCreate && <ButtonLink href="/live/events/new">Register event</ButtonLink>}
      </PageHeader>
      <InlineError message={error} />
      {loading && !data && <p className="text-sm text-olive-2" role="status">Loading</p>}
      {data && events.length === 0 && (
        <EmptyState
          title="No events yet"
          description="Register your first event to see its waste forecast."
          image="empty-events"
          action={canCreate ? <ButtonLink href="/live/events/new">Register event</ButtonLink> : undefined}
        />
      )}
      {events.length > 0 && (
        <TableWrap caption="Events" minWidth={720}>
          <thead>
            <tr>
              <th className={th} scope="col">Event</th>
              <th className={th} scope="col">Date</th>
              <th className={th} scope="col">Status</th>
              <th className={`${th} text-right`} scope="col">Forecast</th>
              <th className={`${th} text-right`} scope="col">Declared</th>
            </tr>
          </thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.event_id}>
                <td className={td}>
                  <Link href={`/live/events/${e.event_id}`} className="font-bold text-forest underline-offset-4 hover:underline">
                    {e.name}
                  </Link>
                  <span className="block text-xs text-stone-600">{e.venue}</span>
                </td>
                <td className={`${td} tabular-nums`}>{day(e.date)}</td>
                <td className={td}>{cap(e.status)}</td>
                <td className={`${td} text-right tabular-nums`}>{kg(e.estimated_waste_kg)}</td>
                <td className={`${td} text-right tabular-nums`}>{e.actual_waste_kg ? kg(e.actual_waste_kg) : "Not yet"}</td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
    </>
  );
}
