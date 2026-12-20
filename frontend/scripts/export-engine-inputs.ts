// Step 1 of engine verification: write the demo optimizer inputs to JSON so the
// Python engine can solve exactly the same problems.
// Run: npx tsx scripts/export-engine-inputs.ts

import { writeFileSync } from "node:fs";
import { createSeed, DEMO_NOW } from "../src/lib/demo/seed";
import { planningPartners, planningPool, transportCostsFor } from "../src/lib/selectors";
import { applyScenario } from "../src/lib/engine/solver";

const s = createSeed();
const batches = planningPool(s);
const facilities = planningPartners(s);
const transport_costs = transportCostsFor(s, batches, facilities);
const later = (h: number) => new Date(Date.parse(DEMO_NOW) + h * 3_600_000).toISOString();

const base = { batches, facilities, transport_costs, horizon: DEMO_NOW };
const scenario = (disabled: string[], overrides: Record<string, number> = {}) =>
  applyScenario(facilities, { disabled_facility_ids: disabled, capacity_overrides: overrides });

const cases = {
  "demo-baseline": base,
  "demo-no-rebloom": { ...base, facilities: scenario(["partner-rebloom"]) },
  "demo-no-sugandh": { ...base, facilities: scenario(["partner-sugandh"]) },
  "demo-no-greenearth": { ...base, facilities: scenario(["partner-greenearth"]) },
  "demo-standby-on": {
    ...base,
    facilities: facilities.map((f) => (f.id === "partner-deccan" ? { ...f, is_available: true, capacity_kg: 80 } : f)),
  },
  "demo-compost-120": { ...base, facilities: scenario([], { "partner-greenearth": 120 }) },
  "demo-delay-36h": { ...base, horizon: later(36) },
};

writeFileSync(new URL("./fixtures/engine-inputs.json", import.meta.url), JSON.stringify(cases, null, 1));
console.log(`wrote ${Object.keys(cases).length} cases`);
