"use client";

import Link from "next/link";
import { ArrowRight, TriangleAlert } from "lucide-react";
import type { Role } from "@/lib/domain";
import { formatDate, formatKg, roleLabel } from "@/lib/format";
import { actionQueue, freeCapacityKg, traceAll, upcomingEvents, venueOf } from "@/lib/selectors";
import { useAppState } from "@/lib/store";
import { PipelineStrip } from "@/components/pipeline-strip";
import { EmptyState, PageHeader, Panel, Section, SyntheticNotice } from "@/components/ui";

interface Task {
  label: string;
  detail: string;
  href: string;
  roles: Role[];
}

export function OverviewView() {
  const s = useAppState();
  const trace = traceAll(s);
  const q = actionQueue(s);
  const free = freeCapacityKg(s);
  const upcoming = upcomingEvents(s);
  const upcomingKg = upcoming.reduce((sum, e) => sum + e.forecast.kg, 0);
  const nominalCapacity = s.partners.filter((p) => p.is_available).reduce((sum, p) => sum + p.capacity_kg, 0);

  const tasks: Task[] = [
    {
      label: `${formatKg(q.unplanned_kg)} declared waste has no plan`,
      detail: "Run the recovery planner",
      href: "/planner",
      roles: ["admin"],
    },
    {
      label: `${q.awaiting_partner} recovery request${q.awaiting_partner === 1 ? "" : "s"} waiting for a partner`,
      detail: "Accept or reject",
      href: "/collections",
      roles: ["recycler", "admin"],
    },
    {
      label: `${q.to_schedule} accepted request${q.to_schedule === 1 ? "" : "s"} need a pickup time`,
      detail: "Schedule pickups",
      href: "/collections",
      roles: ["collector", "admin"],
    },
    {
      label: `${q.to_collect} pickup${q.to_collect === 1 ? "" : "s"} to collect and weigh`,
      detail: "Record collected weight",
      href: "/collections",
      roles: ["collector", "admin"],
    },
    {
      label: `${q.to_receive} load${q.to_receive === 1 ? "" : "s"} on the way to partners`,
      detail: "Confirm intake",
      href: "/collections",
      roles: ["recycler", "admin"],
    },
    {
      label: `${q.to_process} load${q.to_process === 1 ? "" : "s"} received, not yet processed`,
      detail: "Confirm processing",
      href: "/collections",
      roles: ["recycler", "admin"],
    },
  ];
  const counts = [q.unplanned_kg, q.awaiting_partner, q.to_schedule, q.to_collect, q.to_receive, q.to_process];
  const myTasks = tasks.filter((t, i) => counts[i] > 0 && t.roles.includes(s.role));

  return (
    <>
      <PageHeader
        title="Overview"
        description="Where floral waste is right now, from forecast to verified processing."
      />
      <SyntheticNotice />

      <Section
        title="Recovery pipeline"
        description="Planned and declared amounts on the left; weights recorded by collectors and partners on the right."
      >
        <PipelineStrip trace={trace} />
      </Section>

      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-5">
        <Section title="Needs attention" description={`For ${roleLabel[s.role].toLowerCase()}.`} className="lg:col-span-3">
          {myTasks.length === 0 ? (
            <EmptyState title="Nothing is waiting on you" description="New work shows up here as events are declared and plans are sent." />
          ) : (
            <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-white">
              {myTasks.map((t) => (
                <li key={t.label}>
                  <Link href={t.href} className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-stone-50">
                    <span>
                      <span className="block text-sm font-medium tabular-nums">{t.label}</span>
                      <span className="block text-xs text-stone-600">{t.detail}</span>
                    </span>
                    <ArrowRight className="size-4 shrink-0 text-stone-500" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Capacity right now" className="mt-0 lg:col-span-2">
          <Panel>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-stone-600">Declared waste without a plan</dt>
                <dd className="font-medium tabular-nums">{formatKg(q.unplanned_kg)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-stone-600">Free partner capacity</dt>
                <dd className="font-medium tabular-nums">{formatKg(free)}</dd>
              </div>
            </dl>
            {q.unplanned_kg > free && (
              <p className="mt-4 flex gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-pretty text-amber-900">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                Shortage of {formatKg(q.unplanned_kg - free)}. Some waste cannot be placed unless capacity is added.
              </p>
            )}
          </Panel>
        </Section>
      </div>

      <Section
        title="Upcoming events"
        description={
          upcoming.length > 0
            ? `${formatKg(upcomingKg)} forecast across ${upcoming.length} event${upcoming.length === 1 ? "" : "s"}, against ${formatKg(nominalCapacity)} of total partner capacity.`
            : undefined
        }
        actions={
          <Link href="/events" className="inline-block py-1 text-sm font-medium text-forest underline-offset-4 hover:underline">
            All events
          </Link>
        }
      >
        {upcoming.length === 0 ? (
          <EmptyState
            title="No upcoming events"
            description="Register an event to forecast its floral waste before the day."
            action={
              <Link href="/events/new" className="text-sm font-medium text-forest underline underline-offset-4">
                Register an event
              </Link>
            }
          />
        ) : (
          <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-white">
            {upcoming.map((e) => {
              const v = venueOf(s, e);
              return (
                <li key={e.id}>
                  <Link href={`/events/${e.id}`} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-stone-50">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{e.name}</span>
                      <span className="block text-xs text-stone-600">
                        {formatDate(e.date)} · {v?.name}, {v?.area}
                      </span>
                    </span>
                    <span className="text-sm tabular-nums">
                      <span className="text-stone-600">Forecast </span>
                      <span className="font-medium">{formatKg(e.forecast.kg)}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Section>
    </>
  );
}
