"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { eventTypeLabel, formatDate, formatKg } from "@/lib/format";
import { traceEvent, venueOf } from "@/lib/selectors";
import { useAppState } from "@/lib/store";
import { cn } from "@/lib/utils";
import { ButtonLink, EmptyState, PageHeader, SyntheticNotice, TableWrap, td, th } from "@/components/ui";

export function EventsView() {
  const s = useAppState();
  const events = [...s.events].sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  const canCreate = s.role === "organizer" || s.role === "admin";

  return (
    <>
      <PageHeader
        title="Events"
        description="Register events before the day to forecast floral waste, then declare what was actually left."
      >
        {canCreate && (
          <ButtonLink href="/events/new">
            <Plus className="size-4" aria-hidden />
            Register event
          </ButtonLink>
        )}
      </PageHeader>
      <SyntheticNotice />

      {events.length === 0 ? (
        <EmptyState
          image="empty-events"
          title="No events yet"
          description="Start by registering an upcoming wedding or function."
          action={canCreate ? <ButtonLink href="/events/new">Register event</ButtonLink> : undefined}
        />
      ) : (
        <TableWrap caption="Events with forecast, declared and processed floral waste" minWidth={760}>
          <thead>
            <tr>
              <th className={th}>Event</th>
              <th className={th}>Date</th>
              <th className={th}>Status</th>
              <th className={`${th} text-right`}>Forecast</th>
              <th className={`${th} text-right`}>Declared</th>
              <th className={`${th} text-right`}>Processed</th>
            </tr>
          </thead>
          <tbody>
            {events.map((e) => {
              const t = traceEvent(s, e);
              const v = venueOf(s, e);
              const declared = t.declared > 0;
              return (
                <tr key={e.id} className="hover:bg-stone-50">
                  <td className={td}>
                    <Link href={`/events/${e.id}`} className="inline-block py-1 font-medium text-forest underline-offset-4 hover:underline">
                      {e.name}
                    </Link>
                    <p className="text-xs text-stone-600">
                      {eventTypeLabel[e.type]} · {v?.name}, {v?.area}
                    </p>
                  </td>
                  <td className={`${td} whitespace-nowrap tabular-nums`}>{formatDate(e.date)}</td>
                  <td className={td}>
                    <span
                      className={cn(
                        "text-xs font-medium",
                        e.status === "upcoming" ? "text-stone-700" : declared ? "text-forest" : "text-amber-700",
                      )}
                    >
                      {e.status === "upcoming" ? "Upcoming" : declared ? "Waste declared" : "Needs declaration"}
                    </span>
                  </td>
                  <td className={`${td} text-right tabular-nums`}>{formatKg(t.expected)}</td>
                  <td className={`${td} text-right tabular-nums`}>{declared ? formatKg(t.declared) : "Not yet"}</td>
                  <td className={`${td} text-right tabular-nums`}>{t.processed > 0 ? formatKg(t.processed) : "None yet"}</td>
                </tr>
              );
            })}
          </tbody>
        </TableWrap>
      )}
    </>
  );
}
