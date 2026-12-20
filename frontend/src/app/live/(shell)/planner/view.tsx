"use client";
import { useState } from "react";
import { Button, EmptyState, Figure, InlineError, PageHeader, Panel, Section, TableWrap, td, th } from "@/components/ui";
import { api, errorText, type S } from "@/lib/live/api";
import { useApi } from "@/lib/live/hooks";
import { kg, when, type Partner } from "@/lib/live/types";

type Run = S["RunOut"];
type Report = { recovery_percentage?: number; total_cost?: number; total_allocated_kg?: number; total_unallocated_kg?: number };

export function PlannerView() {
  const partners = useApi<Partner[]>("/v1/partners");
  const runs = useApi<Run[]>("/v1/allocation-runs");
  const [preview, setPreview] = useState<Run | null>(null);
  const [busy, setBusy] = useState<"preview" | "commit" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const names = new Map((partners.data ?? []).map((p) => [p.partner_id, p.name]));

  async function run(mode: "preview" | "commit") {
    setBusy(mode);
    setError(null);
    setDone(null);
    try {
      const res = await api.post<Run>("/v1/allocation-runs", { mode });
      if (mode === "preview") setPreview(res);
      else {
        setPreview(null);
        setDone(`Plan sent. ${res.collection_ids.length} collection${res.collection_ids.length === 1 ? "" : "s"} created and offered to collectors.`);
        void runs.reload();
        void partners.reload();
      }
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(null);
    }
  }

  const report = (preview?.report ?? {}) as Report;
  const allocated = preview ? preview.allocations.reduce((s, a) => s + a.quantity_kg, 0) : 0;
  const unallocated = preview ? preview.unallocated.reduce((s, a) => s + a.quantity_kg, 0) : 0;

  return (
    <>
      <PageHeader
        title="Recovery planner"
        description="BloomOptimize places as much declared waste as possible with verified, compatible partners, then keeps transport and processing cost low. Preview changes nothing."
      >
        <Button onClick={() => void run("preview")} disabled={busy !== null}>{busy === "preview" ? "Running" : "Preview plan"}</Button>
      </PageHeader>
      <InlineError message={error} />
      {done && <p role="status" className="mb-6 rounded-xl bg-forest/10 px-4 py-3 text-sm font-medium text-forest">{done}</p>}

      {!preview && (
        <EmptyState title="No plan on screen" description="Preview the plan to see where each declared batch would go. Nothing is sent until you approve it." />
      )}

      {preview && (
        <>
          <Section title="Proposed plan">
            <Panel>
              <dl className="grid grid-cols-2 gap-6 md:grid-cols-4">
                <Figure label="Recovery" value={`${report.recovery_percentage ?? (allocated + unallocated ? Math.round((allocated / (allocated + unallocated)) * 1000) / 10 : 0)}%`} note="Planned ÷ waiting" tone="good" />
                <Figure label="Placed" value={kg(allocated)} />
                <Figure label="Not placed" value={kg(unallocated)} tone={unallocated > 0 ? "warn" : "default"} />
                <Figure label="Estimated cost" value={`₹${Math.round(report.total_cost ?? preview.allocations.reduce((s, a) => s + a.transport_cost + a.processing_cost, 0))}`} note="Transport + processing" />
              </dl>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Button onClick={() => void run("commit")} disabled={busy !== null || preview.allocations.length === 0}>
                  {busy === "commit" ? "Sending" : "Approve and send"}
                </Button>
                <Button variant="quiet" onClick={() => setPreview(null)}>Discard</Button>
              </div>
            </Panel>
          </Section>
          {preview.allocations.length > 0 && (
            <Section title="Allocations">
              <TableWrap caption="Proposed allocations" minWidth={640}>
                <thead>
                  <tr>
                    <th className={th} scope="col">Batch</th>
                    <th className={th} scope="col">Partner</th>
                    <th className={`${th} text-right`} scope="col">Weight</th>
                    <th className={`${th} text-right`} scope="col">Distance</th>
                    <th className={`${th} text-right`} scope="col">Cost</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.allocations.map((a) => (
                    <tr key={`${a.batch_id}-${a.partner_id}`}>
                      <td className={`${td} font-mono text-xs`}>{a.batch_id}</td>
                      <td className={td}>{names.get(a.partner_id) ?? a.partner_id}</td>
                      <td className={`${td} text-right tabular-nums`}>{kg(a.quantity_kg)}</td>
                      <td className={`${td} text-right tabular-nums`}>{a.distance_km.toFixed(1)} km</td>
                      <td className={`${td} text-right tabular-nums`}>₹{Math.round(a.transport_cost + a.processing_cost)}</td>
                    </tr>
                  ))}
                </tbody>
              </TableWrap>
            </Section>
          )}
          {preview.unallocated.length > 0 && (
            <Section title="Could not be placed">
              <TableWrap caption="Unplaced batches" minWidth={560}>
                <thead>
                  <tr>
                    <th className={th} scope="col">Batch</th>
                    <th className={`${th} text-right`} scope="col">Weight</th>
                    <th className={th} scope="col">Why</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.unallocated.map((u) => (
                    <tr key={u.batch_id}>
                      <td className={`${td} font-mono text-xs`}>{u.batch_id}</td>
                      <td className={`${td} text-right tabular-nums`}>{kg(u.quantity_kg)}</td>
                      <td className={`${td} text-amber-800`}>{u.reason_text}</td>
                    </tr>
                  ))}
                </tbody>
              </TableWrap>
            </Section>
          )}
        </>
      )}

      <Section title="Past runs">
        {runs.data && runs.data.filter((r) => r.mode === "commit").length === 0 ? (
          <p className="text-sm text-olive-2">No plans sent yet.</p>
        ) : (
          <ul className="divide-y divide-forest/10 rounded-2xl border border-forest/10 bg-white/80">
            {(runs.data ?? []).filter((r) => r.mode === "commit").slice(0, 8).map((r) => (
              <li key={r.run_id} className="flex flex-wrap justify-between gap-2 px-4 py-3 text-sm">
                <span>{when(r.created_at)}</span>
                <span className="tabular-nums text-olive-2">{r.collection_ids.length} collections, {kg(r.allocations.reduce((s, a) => s + a.quantity_kg, 0))}</span>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}
