"use client";
import { ButtonLink, EmptyState, Figure, InlineError, PageHeader, Panel, Section } from "@/components/ui";
import { useApi } from "@/lib/live/hooks";
import { useLiveSession } from "@/lib/live/session";
import { collectionStatusLabel, kg, type Summary } from "@/lib/live/types";

const scopeText: Record<Summary["scope"], string> = {
  global: "Across the whole network",
  my_events: "For your events",
  my_partners: "For the partners you run",
  my_collections: "For your collections",
};

export function DashboardView() {
  const { user } = useLiveSession();
  const { data, error, loading } = useApi<Summary>("/v1/analytics/summary");
  const isOwner = user?.role === "organizer" || user?.role === "decorator";

  return (
    <>
      <PageHeader title="Overview" description={data ? scopeText[data.scope] : "Where floral waste is right now."}>
        {isOwner && <ButtonLink href="/live/events/new">Register event</ButtonLink>}
      </PageHeader>
      <InlineError message={error} />
      {loading && !data && <p className="text-sm text-olive-2" role="status">Loading</p>}
      {data && (
        <>
          <Section title="Recovery" description="Recovery is processed weight divided by declared weight. Verified weight only counts after the coordinator checks the photos.">
            <Panel>
              <dl className="grid grid-cols-2 gap-6 md:grid-cols-4">
                <Figure label="Recovery rate" value={`${data.recovery_rate_pct}%`} note="Processed ÷ declared" tone={data.declared_kg ? "good" : "default"} />
                <Figure label="Processed" value={kg(data.processed_kg)} note="Recorded by partners" />
                <Figure label="Verified" value={kg(data.verified_kg)} note="Checked by the coordinator" />
                <Figure label="Declared" value={kg(data.declared_kg)} note={`Forecast ${kg(data.estimated_waste_kg)}`} />
              </dl>
            </Panel>
          </Section>
          <Section title="Pipeline">
            <Panel>
              <dl className="grid grid-cols-2 gap-6 md:grid-cols-4">
                <Figure label="Planned" value={kg(data.allocated_kg)} />
                <Figure label="Collected" value={kg(data.collected_kg)} />
                <Figure label="Received" value={kg(data.received_kg)} />
                <Figure label="Events" value={String(data.events)} />
              </dl>
            </Panel>
          </Section>
          <Section title="Collections by status">
            {Object.values(data.collections_by_status).every((n) => n === 0) ? (
              <EmptyState
                title="No collections yet"
                description={isOwner ? "Register an event and declare its waste. The coordinator then plans where it goes." : "Collections appear here once waste is planned."}
                action={isOwner ? <ButtonLink href="/live/events/new">Register event</ButtonLink> : undefined}
              />
            ) : (
              <Panel>
                <dl className="grid grid-cols-2 gap-6 md:grid-cols-3">
                  {Object.entries(data.collections_by_status).map(([status, n]) => (
                    <Figure key={status} label={collectionStatusLabel[status as keyof typeof collectionStatusLabel] ?? status} value={String(n)} />
                  ))}
                </dl>
              </Panel>
            )}
          </Section>
        </>
      )}
    </>
  );
}
