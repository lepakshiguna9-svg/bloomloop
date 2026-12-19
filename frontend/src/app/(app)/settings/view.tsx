"use client";

import { useState } from "react";
import type { Role } from "@/lib/domain";
import { DEMO_NOW } from "@/lib/demo/seed";
import { TRANSPORT_BASE_PER_KG, TRANSPORT_PER_KM_PER_KG } from "@/lib/demo/places";
import { DISCARD_SHARE, REFERENCE_GUESTS, REFERENCE_KG } from "@/lib/forecast";
import { formatDateTime, roleLabel } from "@/lib/format";
import { resetDemo, setRole, useAppState } from "@/lib/store";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { PageHeader, Panel, Section } from "@/components/ui";

const ROLES = Object.keys(roleLabel) as Role[];

export function SettingsView() {
  const s = useAppState();
  const [resetDone, setResetDone] = useState(false);

  return (
    <>
      <PageHeader title="Settings" />

      <Section title="Demo role" description="Sign-in with Amazon Cognito replaces this once the backend is connected.">
        <fieldset className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <legend className="sr-only">Demo role</legend>
          {ROLES.map((r) => (
            <label
              key={r}
              className="flex cursor-pointer items-center gap-3 rounded-xl border border-stone-200 bg-white p-3 text-sm has-checked:border-forest has-checked:bg-forest/5"
            >
              <input type="radio" name="role" className="accent-forest" checked={s.role === r} onChange={() => setRole(r)} />
              {roleLabel[r]}
            </label>
          ))}
        </fieldset>
      </Section>

      <Section title="Demo data" description={`Saved in this browser only. Demo clock is fixed at ${formatDateTime(DEMO_NOW)} IST.`}>
        <Panel className="flex flex-wrap items-center justify-between gap-4">
          <p className="max-w-prose text-sm text-pretty text-stone-700">
            Resetting restores the three-wedding scenario and removes every event, declaration, plan and collection added
            since.
          </p>
          <ConfirmDialog
            trigger="Reset demo data"
            title="Reset all demo data?"
            description="Events, declarations, plans and collection records you added in this browser will be removed. This cannot be undone."
            confirmLabel="Reset"
            onConfirm={() => {
              resetDemo();
              setResetDone(true);
            }}
          />
        </Panel>
        {resetDone && (
          <p role="status" className="mt-2 text-sm text-forest">
            Demo data restored.
          </p>
        )}
      </Section>

      <Section title="Planning assumptions" description="All configurable. None of these are measured values.">
        <Panel>
          <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-stone-600">Forecast from inventory</dt>
              <dd>{Math.round(DISCARD_SHARE * 100)}% of purchased flowers discarded</dd>
            </div>
            <div>
              <dt className="text-stone-600">Forecast reference</dt>
              <dd>
                {REFERENCE_KG} kg per ceremony, scaled from {REFERENCE_GUESTS} guests
              </dd>
            </div>
            <div>
              <dt className="text-stone-600">Placeholder transport cost</dt>
              <dd>
                {TRANSPORT_BASE_PER_KG} + {TRANSPORT_PER_KM_PER_KG} per km, per kg (straight-line distance)
              </dd>
            </div>
            <div>
              <dt className="text-stone-600">Optimizer</dt>
              <dd>Min-cost flow, mirrors the backend engine. Backend API not connected yet.</dd>
            </div>
          </dl>
        </Panel>
      </Section>
    </>
  );
}
