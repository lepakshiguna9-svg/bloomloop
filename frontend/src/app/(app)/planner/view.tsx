"use client";

import Link from "next/link";
import { useState } from "react";
import { Route, Send, TriangleAlert } from "lucide-react";
import { formatCost, formatDateTime, formatKg, formatPercent, pct } from "@/lib/format";
import { freeCapacityKg, isPlanStale, planningPool, runGreedy } from "@/lib/selectors";
import { runPlan, sendPlan, useAppState } from "@/lib/store";
import { AllocationTable, FlowChart, UnplacedList, planFlows } from "@/components/plan-details";
import {
  Button,
  EmptyState,
  Figure,
  InlineError,
  PageHeader,
  Panel,
  Section,
  SolverStatusBadge,
  SyntheticNotice,
} from "@/components/ui";

const kg = (rows: { quantity_kg: number }[]) => rows.reduce((s, r) => s + r.quantity_kg, 0);

export function PlannerView() {
  const s = useAppState();
  const [error, setError] = useState<string | null>(null);
  const [sentCount, setSentCount] = useState<number | null>(null);

  const pool = planningPool(s);
  const poolKg = kg(pool);
  const free = freeCapacityKg(s);
  const plan = s.plans.find((p) => !p.sent);
  const stale = plan ? isPlanStale(s, plan) : false;

  function run() {
    const r = runPlan();
    setError(r.ok ? null : r.error);
    setSentCount(null);
  }

  function send() {
    if (!plan) return;
    const r = sendPlan(plan.id);
    setError(r.ok ? null : r.error);
    setSentCount(r.ok ? r.value : null);
  }

  const result = plan?.result;
  const offered = plan ? Object.values(plan.pool).reduce((a, b) => a + b, 0) : 0;
  const placed = result ? kg(result.allocations) : 0;
  const greedy = plan && !stale ? runGreedy(s) : null;
  const greedyPlaced = greedy ? kg(greedy.allocations) : 0;

  return (
    <>
      <PageHeader
        title="Recovery planner"
        description="BloomOptimize places as much declared waste as possible with compatible partners, then keeps transport and processing cost low. It never exceeds capacity or sends material a partner does not accept."
      />
      <SyntheticNotice />

      <Panel className="mb-10">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <dl className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            <Figure label="Waste waiting for a plan" value={formatKg(poolKg)} note={`${pool.length} batch${pool.length === 1 ? "" : "es"}`} />
            <Figure label="Free partner capacity" value={formatKg(free)} />
            <Figure
              label="Capacity gap"
              value={poolKg > free ? formatKg(poolKg - free) : "None"}
              tone={poolKg > free ? "warn" : "good"}
            />
          </dl>
          <Button onClick={run} disabled={pool.length === 0}>
            <Route className="size-4" aria-hidden />
            {plan ? "Run again" : "Run optimizer"}
          </Button>
        </div>
        <div className="mt-3">
          <InlineError message={error} />
        </div>
      </Panel>

      {sentCount !== null && (
        <p role="status" className="mb-8 rounded-lg border border-forest/20 bg-forest/5 px-4 py-3 text-sm text-forest">
          {sentCount} recovery request{sentCount === 1 ? "" : "s"} sent to partners.{" "}
          <Link href="/collections" className="font-medium underline underline-offset-4">
            Track them in Collections
          </Link>
        </p>
      )}

      {!plan || !result ? (
        pool.length === 0 ? (
          <EmptyState
            title="All declared waste has a plan"
            description="Declared waste from completed events appears here once it is ready to be planned."
            action={
              <Link href="/events" className="text-sm font-medium text-forest underline underline-offset-4">
                Go to events
              </Link>
            }
          />
        ) : (
          <EmptyState
            title="No plan yet"
            description="Run the optimizer to see where each batch should go. Nothing is sent until you approve it."
          />
        )
      ) : (
        <div aria-live="polite">
          {stale && (
            <p className="mb-6 flex gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              Declarations or partner capacity changed after this plan ran. Run it again before sending.
            </p>
          )}

          <Section
            title="Proposed plan"
            description={`Computed ${formatDateTime(plan.created_at)}.`}
            actions={<SolverStatusBadge status={result.solver_status} />}
          >
            <dl className="mb-6 grid grid-cols-2 gap-6 sm:grid-cols-4">
              <Figure label="Recovery" value={formatPercent(pct(placed, offered))} tone={placed < offered ? "warn" : "good"} />
              <Figure label="Allocated" value={formatKg(placed)} />
              <Figure label="Unplaced" value={formatKg(offered - placed)} tone={offered - placed > 0 ? "bad" : "default"} />
              <Figure label="Est. cost" value={formatCost(result.total_cost)} note="Synthetic cost units" />
            </dl>

            {greedy && (
              <p className="mb-6 max-w-prose text-sm text-pretty text-stone-700">
                For comparison, sending each batch to its cheapest compatible partner in order would place{" "}
                <span className="font-medium tabular-nums">{formatKg(greedyPlaced)}</span>.
                {placed > greedyPlaced + 1e-6
                  ? ` The optimizer places ${formatKg(placed - greedyPlaced)} more by reserving scarce capacity for material that has fewer options.`
                  : " The optimizer matches it on this input."}
              </p>
            )}

            <Panel>
              <FlowChart links={planFlows(s, result)} />
            </Panel>
          </Section>

          {result.unallocated_batches.length > 0 && (
            <Section title="Unplaced waste" description="Reported so it can be handled another way. It is not counted as recovered.">
              <UnplacedList s={s} result={result} />
            </Section>
          )}

          <Section title="Allocations">
            <AllocationTable s={s} result={result} caption="Proposed allocation of each batch to a partner" />
          </Section>

          <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-stone-200 pt-6">
            <Button onClick={send} disabled={stale || result.allocations.length === 0}>
              <Send className="size-4" aria-hidden />
              Send requests to partners
            </Button>
            <p className="text-sm text-stone-600">
              {stale
                ? "Run the optimizer again first."
                : `Creates ${result.allocations.length} request${result.allocations.length === 1 ? "" : "s"}. Partners must accept before pickup.`}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
